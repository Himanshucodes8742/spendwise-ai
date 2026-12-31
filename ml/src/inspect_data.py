"""Phase A: Inspect raw Zenodo Instagram sponsored and unsponsored post CSVs."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "ml" / "data" / "raw" / "zenodo"
SPONSORED_PATH = RAW_DIR / "sponsored_posts.csv"
UNSPONSORED_PATH = RAW_DIR / "unsponsored_posts.csv"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"

NUMERIC_COLS = ["user_followers", "likes", "comments"]


def _numeric_summary(series: pd.Series) -> dict[str, Any]:
    clean = pd.to_numeric(series, errors="coerce").dropna()
    if clean.empty:
        return {"count": 0}
    quantiles = clean.quantile([0.25, 0.5, 0.75, 0.9, 0.95, 0.99])
    return {
        "count": int(clean.shape[0]),
        "min": float(clean.min()),
        "p25": float(quantiles.loc[0.25]),
        "median": float(quantiles.loc[0.5]),
        "p75": float(quantiles.loc[0.75]),
        "p90": float(quantiles.loc[0.9]),
        "p95": float(quantiles.loc[0.95]),
        "p99": float(quantiles.loc[0.99]),
        "max": float(clean.max()),
        "mean": round(float(clean.mean()), 4),
        "std": round(float(clean.std()), 4),
        "zero_count": int((clean == 0).sum()),
        "negative_count": int((clean < 0).sum()),
    }


def inspect_single_dataset(name: str, path: Path) -> tuple[pd.DataFrame, dict[str, Any]]:
    if not path.exists():
        raise FileNotFoundError(f"Required raw dataset not found: {path}")

    # Load once with dtype inference for inspection, and read IDs as string to avoid float truncation
    inferred_df = pd.read_csv(path)
    df = pd.read_csv(path, dtype={"user_id": "string", "id": "string"})

    missing_values = {col: int(df[col].isna().sum()) for col in df.columns}
    inferred_dtypes = {col: str(dtype) for col, dtype in inferred_df.dtypes.items()}

    invalid_numeric = {}
    negative_values = {}
    distributions = {}

    for col in NUMERIC_COLS:
        if col in df.columns:
            coerced = pd.to_numeric(df[col], errors="coerce")
            non_null_raw = df[col].notna()
            non_numeric_count = int((non_null_raw & coerced.isna()).sum())
            non_integer_count = int((coerced.dropna() % 1 != 0).sum())
            invalid_numeric[col] = {
                "non_numeric": non_numeric_count,
                "non_integer": non_integer_count,
            }
            negative_values[col] = int((coerced < 0).sum())
            distributions[col] = _numeric_summary(df[col])

    duplicate_rows = int(df.duplicated().sum())
    duplicate_post_ids = int(df["id"].dropna().duplicated().sum()) if "id" in df.columns else 0
    unique_post_ids = int(df["id"].dropna().nunique()) if "id" in df.columns else 0
    unique_creators = int(df["user_id"].dropna().nunique()) if "user_id" in df.columns else 0

    posts_per_creator = (
        df["user_id"].dropna().value_counts() if "user_id" in df.columns else pd.Series(dtype=int)
    )
    multi_post_creators = int((posts_per_creator > 1).sum()) if not posts_per_creator.empty else 0

    summary = {
        "name": name,
        "path": str(path.relative_to(PROJECT_ROOT)),
        "shape": {"rows": int(df.shape[0]), "columns": int(df.shape[1])},
        "columns": list(df.columns),
        "inferred_dtypes": inferred_dtypes,
        "missing_values": missing_values,
        "duplicate_full_rows": duplicate_rows,
        "duplicate_post_ids_within_file": duplicate_post_ids,
        "unique_post_ids": unique_post_ids,
        "unique_creators": unique_creators,
        "creators_with_multiple_posts": multi_post_creators,
        "max_posts_by_single_creator": int(posts_per_creator.max()) if not posts_per_creator.empty else 0,
        "invalid_numeric_values": invalid_numeric,
        "negative_values": negative_values,
        "zero_follower_posts": int((pd.to_numeric(df["user_followers"], errors="coerce") == 0).sum())
        if "user_followers" in df.columns
        else 0,
        "distributions": distributions,
    }
    return df, summary


def run_inspection() -> dict[str, Any]:
    if not SPONSORED_PATH.exists() or not UNSPONSORED_PATH.exists():
        missing = [str(p) for p in (SPONSORED_PATH, UNSPONSORED_PATH) if not p.exists()]
        raise FileNotFoundError(f"Missing required CSV file(s): {', '.join(missing)}")

    sponsored_df, sponsored_summary = inspect_single_dataset("sponsored_posts", SPONSORED_PATH)
    unsponsored_df, unsponsored_summary = inspect_single_dataset("unsponsored_posts", UNSPONSORED_PATH)

    sponsored_ids = set(sponsored_df["id"].dropna().astype(str))
    unsponsored_ids = set(unsponsored_df["id"].dropna().astype(str))
    overlapping_post_ids = sponsored_ids & unsponsored_ids

    sponsored_creators = set(sponsored_df["user_id"].dropna().astype(str))
    unsponsored_creators = set(unsponsored_df["user_id"].dropna().astype(str))
    overlapping_creators = sponsored_creators & unsponsored_creators

    combined_unique_creators = sponsored_creators | unsponsored_creators
    combined_unique_post_ids = sponsored_ids | unsponsored_ids

    report = {
        "files_verified": True,
        "datasets": {
            "sponsored": sponsored_summary,
            "unsponsored": unsponsored_summary,
        },
        "cross_dataset_checks": {
            "schemas_match": list(sponsored_df.columns) == list(unsponsored_df.columns),
            "total_raw_rows": int(len(sponsored_df) + len(unsponsored_df)),
            "overlapping_post_ids_across_files": len(overlapping_post_ids),
            "total_unique_post_ids_across_files": len(combined_unique_post_ids),
            "total_unique_creators_across_files": len(combined_unique_creators),
            "creators_in_both_datasets": len(overlapping_creators),
            "creators_only_sponsored": len(sponsored_creators - unsponsored_creators),
            "creators_only_unsponsored": len(unsponsored_creators - sponsored_creators),
        },
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    json_path = REPORTS_DIR / "data_quality_report.json"
    json_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    md_lines = [
        "# SpendWise AI — Zenodo Instagram Data Quality Report",
        "",
        "## 1. File Verification & Shapes",
        f"- `{sponsored_summary['path']}`: {sponsored_summary['shape']['rows']:,} rows × {sponsored_summary['shape']['columns']} columns",
        f"- `{unsponsored_summary['path']}`: {unsponsored_summary['shape']['rows']:,} rows × {unsponsored_summary['shape']['columns']} columns",
        f"- Schemas match: `{report['cross_dataset_checks']['schemas_match']}` (`{', '.join(sponsored_summary['columns'])}`)",
        "",
        "## 2. Missing, Duplicate & Invalid Values",
        f"- Sponsored missing values: `{sponsored_summary['missing_values']}`",
        f"- Unsponsored missing values: `{unsponsored_summary['missing_values']}`",
        f"- Sponsored duplicate post IDs (within file): `{sponsored_summary['duplicate_post_ids_within_file']}`",
        f"- Unsponsored duplicate post IDs (within file): `{unsponsored_summary['duplicate_post_ids_within_file']}`",
        f"- Overlapping post IDs across both files: `{report['cross_dataset_checks']['overlapping_post_ids_across_files']}`",
        f"- Sponsored negative values: `{sponsored_summary['negative_values']}`",
        f"- Unsponsored negative values: `{unsponsored_summary['negative_values']}`",
        f"- Zero-follower posts: sponsored=`{sponsored_summary['zero_follower_posts']}`, unsponsored=`{unsponsored_summary['zero_follower_posts']}`",
        "",
        "## 3. Creator Counts & Overlap",
        f"- Unique creators in sponsored: `{sponsored_summary['unique_creators']:,}` (multi-post creators: `{sponsored_summary['creators_with_multiple_posts']:,}`, max posts: `{sponsored_summary['max_posts_by_single_creator']}`)",
        f"- Unique creators in unsponsored: `{unsponsored_summary['unique_creators']:,}` (multi-post creators: `{unsponsored_summary['creators_with_multiple_posts']:,}`, max posts: `{unsponsored_summary['max_posts_by_single_creator']}`)",
        f"- Total unique creators combined: `{report['cross_dataset_checks']['total_unique_creators_across_files']:,}`",
        f"- Creators appearing in BOTH datasets: `{report['cross_dataset_checks']['creators_in_both_datasets']:,}`",
        "",
        "## 4. Key Distributions (Min / Median / P95 / Max)",
    ]

    for ds_key, ds_label in [("sponsored", "Sponsored"), ("unsponsored", "Unsponsored")]:
        ds = report["datasets"][ds_key]
        md_lines.append(f"### {ds_label}")
        for col in NUMERIC_COLS:
            d = ds["distributions"][col]
            md_lines.append(
                f"- `{col}`: min={d['min']:.0f}, median={d['median']:.0f}, p95={d['p95']:.0f}, max={d['max']:.0f}, mean={d['mean']:.2f}, zeros={d['zero_count']}"
            )
        md_lines.append("")

    md_path = REPORTS_DIR / "data_quality_report.md"
    md_path.write_text("\n".join(md_lines), encoding="utf-8")

    return report


def main() -> None:
    report = run_inspection()
    print("=== PHASE A: DATA INSPECTION COMPLETE ===")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
