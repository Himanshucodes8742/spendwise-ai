"""Phase C: Leakage-free feature engineering for SpendWise AI engagement models."""

from __future__ import annotations

import numpy as np
import pandas as pd

IDENTIFIER_COLUMNS = ["id", "user_id"]
TARGET_COLUMNS = ["likes", "comments"]

FEATURE_COLUMNS = [
    "user_followers",
    "sponsored",
    "log_user_followers",
    "is_zero_followers",
    "sponsored_x_log_followers",
]

SKIPPED_FEATURES_RATIONALE = {
    "id_and_user_id": (
        "Identifiers are never used as predictive features to avoid memorizing "
        "creator IDs or scraping artifacts."
    ),
    "creator_historical_avg_likes_and_comments": (
        "Excluded to guarantee zero target leakage: the Zenodo CSVs contain no "
        "verified timestamp column, 58.5% of rows belong to single-post creators "
        "with no history, and creator-grouped test splits evaluate unseen creators."
    ),
    "creator_historical_post_count": (
        "Excluded because post counts within the scraped Zenodo sample reflect "
        "dataset collection depth rather than an account's real Instagram post count "
        "and are unavailable at cold-start inference time."
    ),
}


def build_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create strictly leakage-free model input features from creator & post metadata."""
    required = {"user_followers", "sponsored"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Missing required columns for feature engineering: {sorted(missing)}")

    followers = pd.to_numeric(df["user_followers"], errors="raise").astype("float64")
    sponsored = pd.to_numeric(df["sponsored"], errors="raise").astype("int64")

    if (followers < 0).any():
        raise ValueError("user_followers cannot be negative.")
    if not sponsored.isin([0, 1]).all():
        raise ValueError("sponsored must contain only 0 or 1.")

    log_followers = np.log1p(followers)
    is_zero_followers = (followers == 0).astype("int64")
    sponsored_x_log_followers = sponsored * log_followers

    features = pd.DataFrame(
        {
            "user_followers": followers,
            "sponsored": sponsored,
            "log_user_followers": log_followers,
            "is_zero_followers": is_zero_followers,
            "sponsored_x_log_followers": sponsored_x_log_followers,
        },
        index=df.index,
    )
    return features[FEATURE_COLUMNS]
