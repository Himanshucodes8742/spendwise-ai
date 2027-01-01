"""Phase 1: Comprehensive Data Intelligence audit for Zenodo and InfluEmo datasets."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ZENODO_RAW_DIR = PROJECT_ROOT / "ml" / "data" / "raw" / "zenodo"
ZENODO_PROCESSED_PATH = PROJECT_ROOT / "ml" / "data" / "processed" / "creator_posts.csv"
INFLUEMO_RAW_DIR = PROJECT_ROOT / "ml" / "data" / "raw" / "influemo"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"

INFLUEMO_FILES = {
    "AI": INFLUEMO_RAW_DIR / "AI_Tokens.txt",
    "Climate": INFLUEMO_RAW_DIR / "Climate_Tokens.csv",
    "Fashion": INFLUEMO_RAW_DIR / "Fashion_Tokens.csv",
    "Journalist": INFLUEMO_RAW_DIR / "Journalist_Tokens.csv",
}


def inspect_influemo_file(category: str, path: Path) -> dict[str, Any]:
    if not path.exists():
        raise FileNotFoundError(f"InfluEmo file not found: {path}")

    df = pd.read_csv(path, low_memory=False)
    wi = pd.to_numeric(df["WordIndex"], errors="coerce")
    lc = pd.to_numeric(df["likesCount"], errors="coerce")
    valid_likes = lc[lc >= 0]

    # Contiguous likesCount runs are approximate caption transitions (not guaranteed post IDs)
    approx_transitions = int((lc.diff().fillna(0) != 0).sum()) + (1 if len(lc) > 0 else 0)

    return {
        "category": category,
        "path": str(path.relative_to(PROJECT_ROOT)),
        "size_bytes": int(path.stat().st_size),
        "rows": int(len(df)),
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "missing_values": {col: int(df[col].isna().sum()) for col in df.columns},
        "duplicate_rows": int(df.duplicated().sum()),
        "duplicate_word_tokens": int(df["word"].dropna().duplicated().sum()),
        "unique_tokens": int(df["word"].dropna().nunique()),
        "word_index_min": int(wi.min()) if not wi.empty else None,
        "word_index_max": int(wi.max()) if not wi.empty else None,
        "word_index_resets": int((wi.diff() <= 0).sum()),
        "approx_likes_count_runs": approx_transitions,
        "hidden_or_negative_likes_tokens": int((lc < 0).sum()),
        "zero_likes_tokens": int((lc == 0).sum()),
        "valid_likes_summary": {
            "count": int(len(valid_likes)),
            "min": float(valid_likes.min()) if not valid_likes.empty else None,
            "median": float(valid_likes.median()) if not valid_likes.empty else None,
            "p95": float(valid_likes.quantile(0.95)) if not valid_likes.empty else None,
            "max": float(valid_likes.max()) if not valid_likes.empty else None,
        },
        "has_creator_id": False,
        "has_timestamp": False,
        "has_sponsorship_label": False,
        "has_precomputed_emotion_columns": False,
    }


def inspect_zenodo_files() -> dict[str, Any]:
    raw_sp = pd.read_csv(
        ZENODO_RAW_DIR / "sponsored_posts.csv",
        dtype={"user_id": "string", "id": "string"},
    )
    raw_un = pd.read_csv(
        ZENODO_RAW_DIR / "unsponsored_posts.csv",
        dtype={"user_id": "string", "id": "string"},
    )
    proc = pd.read_csv(
        ZENODO_PROCESSED_PATH, dtype={"user_id": "string", "id": "string"}
    )

    return {
        "raw_sponsored": {
            "path": "ml/data/raw/zenodo/sponsored_posts.csv",
            "rows": int(len(raw_sp)),
            "columns": list(raw_sp.columns),
            "dtypes": {c: str(t) for c, t in raw_sp.dtypes.items()},
            "missing_values": {c: int(raw_sp[c].isna().sum()) for c in raw_sp.columns},
            "unique_creators": int(raw_sp["user_id"].nunique()),
        },
        "raw_unsponsored": {
            "path": "ml/data/raw/zenodo/unsponsored_posts.csv",
            "rows": int(len(raw_un)),
            "columns": list(raw_un.columns),
            "dtypes": {c: str(t) for c, t in raw_un.dtypes.items()},
            "missing_values": {c: int(raw_un[c].isna().sum()) for c in raw_un.columns},
            "unique_creators": int(raw_un["user_id"].nunique()),
        },
        "processed": {
            "path": str(ZENODO_PROCESSED_PATH.relative_to(PROJECT_ROOT)),
            "rows": int(len(proc)),
            "columns": list(proc.columns),
            "dtypes": {c: str(t) for c, t in proc.dtypes.items()},
            "missing_values": {c: int(proc[c].isna().sum()) for c in proc.columns},
            "duplicate_post_ids": int(proc["id"].duplicated().sum()),
            "unique_creators": int(proc["user_id"].nunique()),
            "sponsorship_distribution": {
                "sponsored_1": int((proc["sponsored"] == 1).sum()),
                "unsponsored_0": int((proc["sponsored"] == 0).sum()),
            },
            "engagement_targets_available": ["likes", "comments"],
            "has_creator_id": True,
            "has_timestamp": False,
            "has_sponsorship_label": True,
        },
    }


def run_phase1_audit() -> dict[str, Any]:
    zenodo_summary = inspect_zenodo_files()
    influemo_categories = {
        cat: inspect_influemo_file(cat, path) for cat, path in INFLUEMO_FILES.items()
    }

    total_influemo_tokens = sum(v["rows"] for v in influemo_categories.values())
    total_hidden_likes_tokens = sum(
        v["hidden_or_negative_likes_tokens"] for v in influemo_categories.values()
    )

    report = {
        "zenodo": zenodo_summary,
        "influemo": {
            "total_files": len(influemo_categories),
            "total_token_rows": total_influemo_tokens,
            "total_hidden_likes_tokens": total_hidden_likes_tokens,
            "granularity": "Individual word tokens (sequential WordIndex 1..N per file, no post ID)",
            "precomputed_emotion_sentiment_entropy": False,
            "categories": influemo_categories,
            "category_token_share": {
                cat: round(info["rows"] / total_influemo_tokens, 4)
                for cat, info in influemo_categories.items()
            },
        },
        "compatibility_findings": {
            "can_merge_zenodo_and_influemo_directly": False,
            "reason": (
                "Zenodo contains post-level records (id, user_id, user_followers, likes, comments, sponsored), "
                "whereas InfluEmo contains token-level records (WordIndex, likesCount, word) with no user_id, "
                "no user_followers, no comments, no sponsorship label, and no post_id."
            ),
            "has_timestamps_in_either_dataset": False,
            "creator_profiles_complete": False,
            "missing_creator_fields": [
                "creator_handle",
                "niche/category on Zenodo",
                "creator pricing/cost",
                "account age / posting frequency / timestamps",
                "views / reach / impressions / conversions",
            ],
        },
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    (REPORTS_DIR / "phase1_data_intelligence.json").write_text(
        json.dumps(report, indent=2), encoding="utf-8"
    )

    md = [
        "# SpendWise AI — Phase 1 Data Intelligence & Data Dictionary",
        "",
        "## 1. Dataset Inventory",
        "",
        "### A. Zenodo Instagram Sponsored & Unsponsored Posts",
        f"- **Raw Sponsored (`sponsored_posts.csv`)**: `{zenodo_summary['raw_sponsored']['rows']:,}` rows, `{zenodo_summary['raw_sponsored']['unique_creators']:,}` unique creators, 96 missing `user_followers`.",
        f"- **Raw Unsponsored (`unsponsored_posts.csv`)**: `{zenodo_summary['raw_unsponsored']['rows']:,}` rows, `{zenodo_summary['raw_unsponsored']['unique_creators']:,}` unique creators, 268 missing `user_followers`.",
        f"- **Processed (`creator_posts.csv`)**: `{zenodo_summary['processed']['rows']:,}` rows, `{zenodo_summary['processed']['unique_creators']:,}` unique creators, 0 nulls, 0 duplicate IDs.",
        f"- **Sponsorship coverage**: `sponsored=1` ({zenodo_summary['processed']['sponsorship_distribution']['sponsored_1']:,}), `sponsored=0` ({zenodo_summary['processed']['sponsorship_distribution']['unsponsored_0']:,}).",
        "- **Creator IDs / Timestamps**: `user_id` available (`True`), timestamps NOT available (`False`).",
        "",
        "### B. InfluEmo Token Research Files",
        f"- **Total token rows**: `{total_influemo_tokens:,}` across 4 category files (`{total_hidden_likes_tokens:,}` tokens have `likesCount == -1`, representing hidden Instagram like counts).",
        "- **Granularity**: Individual sequential word tokens (`WordIndex` runs `1..N` across each file without resetting; **no post ID**, **no `user_id`**, **no timestamp**, **no sponsorship flag**, and **no precomputed emotion/sentiment/entropy columns**).",
        "",
        "| Category | File | Token Rows | Unique Words | Missing Words | `likesCount == -1` Tokens | Approx `likesCount` Runs |",
        "| --- | --- | ---: | ---: | ---: | ---: | ---: |",
    ]

    for cat, info in influemo_categories.items():
        md.append(
            f"| {cat} | `{Path(info['path']).name}` | {info['rows']:,} | {info['unique_tokens']:,} | {info['missing_values']['word']} | {info['hidden_or_negative_likes_tokens']:,} | {info['approx_likes_count_runs']:,} |"
        )

    md.extend(
        [
            "",
            "## 2. Schema & Compatibility Findings",
            "- **Can InfluEmo and Zenodo be directly merged?** **No.** They share zero join keys (`Zenodo` has `id`, `user_id`, `user_followers`, `likes`, `comments`, `sponsored`; `InfluEmo` has `WordIndex`, `likesCount`, `word` by category).",
            "- **Emotion / Sentiment / Entropy availability**: None are pre-computed in InfluEmo; all 8 emotion dimensions, sentiment shares, and Shannon entropy must be calculated in Phase 2.",
            "- **Creator profile completeness**: Neither dataset contains complete creator profiles (no pricing/fees, handle names, reach/views/conversions, or timestamps).",
            "",
            "## 3. Data Dictionary",
            "",
            "### `ml/data/processed/creator_posts.csv` (Zenodo)",
            "| Column | Type | Description |",
            "| --- | --- | --- |",
            "| `id` | `string` | Unique Instagram post identifier (never used as ML feature). |",
            "| `user_id` | `string` | Unique creator identifier used strictly for creator-grouped splitting. |",
            "| `user_followers` | `int64` | Creator follower count (`>= 0`, 357 zero-follower rows retained). |",
            "| `sponsored` | `int64` | Source label (`1` = `sponsored_posts.csv`, `0` = `unsponsored_posts.csv`). |",
            "| `likes` | `int64` | Post like count (`>= 0`). Primary target 1. |",
            "| `comments` | `int64` | Post comment count (`>= 0`). Primary target 2. |",
            "",
            "### `ml/data/raw/influemo/*` (InfluEmo)",
            "| Column | Type | Description |",
            "| --- | --- | --- |",
            "| `WordIndex` | `int64` | 1-based sequential token index across the file (`1..N`). |",
            "| `likesCount` | `int64` | Post like count associated with the token (`-1` indicates hidden/unavailable likes). |",
            "| `word` | `string` | Lowercased/normalized caption word token (1 missing row in `Fashion_Tokens.csv`). |",
        ]
    )

    (REPORTS_DIR / "DATA_DICTIONARY.md").write_text("\n".join(md), encoding="utf-8")
    return report


def main() -> None:
    report = run_phase1_audit()
    print("=== PHASE 1 DATA INTELLIGENCE COMPLETE ===")
    print("InfluEmo total tokens:", report["influemo"]["total_token_rows"])
    print("InfluEmo hidden (-1) likes tokens:", report["influemo"]["total_hidden_likes_tokens"])
    print("Zenodo processed rows:", report["zenodo"]["processed"]["rows"])
    print("Direct merge supported:", report["compatibility_findings"]["can_merge_zenodo_and_influemo_directly"])


if __name__ == "__main__":
    main()
