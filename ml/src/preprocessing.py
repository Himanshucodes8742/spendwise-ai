"""Phase B: Preprocess raw Zenodo Instagram CSVs into ml/data/processed/creator_posts.csv."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "ml" / "data" / "raw" / "zenodo"
SPONSORED_PATH = RAW_DIR / "sponsored_posts.csv"
UNSPONSORED_PATH = RAW_DIR / "unsponsored_posts.csv"

PROCESSED_DIR = PROJECT_ROOT / "ml" / "data" / "processed"
PROCESSED_PATH = PROCESSED_DIR / "creator_posts.csv"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"
PREPROCESSING_REPORT_PATH = REPORTS_DIR / "preprocessing_report.json"

EXPECTED_COLUMNS = ["user_id", "user_followers", "likes", "comments", "id"]
NUMERIC_COLUMNS = ["user_followers", "likes", "comments"]


def load_raw_dataset(path: Path, sponsored_label: int) -> pd.DataFrame:
    if not path.exists():
        raise FileNotFoundError(f"Raw dataset file not found: {path}")

    df = pd.read_csv(path, dtype={"user_id": "string", "id": "string"})
    if list(df.columns) != EXPECTED_COLUMNS:
        raise ValueError(
            f"Schema mismatch in {path.name}: expected {EXPECTED_COLUMNS}, got {list(df.columns)}"
        )

    df["sponsored"] = int(sponsored_label)
    return df


def run_preprocessing() -> dict[str, Any]:
    sponsored_df = load_raw_dataset(SPONSORED_PATH, sponsored_label=1)
    unsponsored_df = load_raw_dataset(UNSPONSORED_PATH, sponsored_label=0)

    # Validate compatible schemas before combining
    if list(sponsored_df.columns) != list(unsponsored_df.columns):
        raise ValueError("Sponsored and unsponsored datasets do not have matching schemas.")

    raw_sponsored_rows = int(len(sponsored_df))
    raw_unsponsored_rows = int(len(unsponsored_df))
    combined = pd.concat([sponsored_df, unsponsored_df], ignore_index=True)
    raw_total_rows = int(len(combined))

    # Strip whitespace on identifier strings and drop missing IDs if any
    combined["user_id"] = combined["user_id"].astype("string").str.strip()
    combined["id"] = combined["id"].astype("string").str.strip()
    before_id_filter = len(combined)
    combined = combined.dropna(subset=["user_id", "id"])
    combined = combined[(combined["user_id"] != "") & (combined["id"] != "")]
    dropped_missing_ids = int(before_id_filter - len(combined))

    # Coerce numeric columns and drop rows with missing numeric values (e.g. missing user_followers)
    for col in NUMERIC_COLUMNS:
        combined[col] = pd.to_numeric(combined[col], errors="coerce")

    missing_followers_rows = int(combined["user_followers"].isna().sum())
    missing_likes_rows = int(combined["likes"].isna().sum())
    missing_comments_rows = int(combined["comments"].isna().sum())

    before_na_drop = len(combined)
    combined = combined.dropna(subset=NUMERIC_COLUMNS)
    dropped_missing_numeric = int(before_na_drop - len(combined))

    # Filter out negative values defensively
    before_neg_filter = len(combined)
    valid_mask = (
        (combined["user_followers"] >= 0)
        & (combined["likes"] >= 0)
        & (combined["comments"] >= 0)
    )
    combined = combined[valid_mask].copy()
    dropped_negative_values = int(before_neg_filter - len(combined))

    # Deduplicate by post ID defensively
    before_dedup = len(combined)
    combined = combined.drop_duplicates(subset=["id"], keep="first").copy()
    dropped_duplicate_ids = int(before_dedup - len(combined))

    # Convert clean numeric columns to integers
    for col in NUMERIC_COLUMNS + ["sponsored"]:
        combined[col] = combined[col].astype("int64")

    # Deterministic column order
    output_columns = ["id", "user_id", "user_followers", "sponsored", "likes", "comments"]
    combined = combined[output_columns].reset_index(drop=True)

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    combined.to_csv(PROCESSED_PATH, index=False)

    report = {
        "raw_files_preserved": True,
        "raw_counts": {
            "sponsored_rows": raw_sponsored_rows,
            "unsponsored_rows": raw_unsponsored_rows,
            "combined_rows": raw_total_rows,
        },
        "cleaning_decisions": {
            "dropped_missing_ids": dropped_missing_ids,
            "missing_followers_rows": missing_followers_rows,
            "missing_likes_rows": missing_likes_rows,
            "missing_comments_rows": missing_comments_rows,
            "dropped_missing_numeric_rows": dropped_missing_numeric,
            "dropped_negative_value_rows": dropped_negative_values,
            "dropped_duplicate_post_ids": dropped_duplicate_ids,
            "zero_follower_rows_retained": int((combined["user_followers"] == 0).sum()),
        },
        "processed_summary": {
            "output_path": str(PROCESSED_PATH.relative_to(PROJECT_ROOT)),
            "rows": int(len(combined)),
            "columns": list(combined.columns),
            "sponsored_rows": int((combined["sponsored"] == 1).sum()),
            "unsponsored_rows": int((combined["sponsored"] == 0).sum()),
            "unique_creators": int(combined["user_id"].nunique()),
        },
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    PREPROCESSING_REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


def main() -> None:
    report = run_preprocessing()
    print("=== PHASE B: PREPROCESSING COMPLETE ===")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
