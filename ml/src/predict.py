"""Phase E: Inference helper for trained SpendWise AI likes and comments models."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

SRC_DIR = Path(__file__).resolve().parent
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from feature_engineering import build_features

PROJECT_ROOT = SRC_DIR.parent.parent
MODELS_DIR = PROJECT_ROOT / "ml" / "models"
LIKES_MODEL_PATH = MODELS_DIR / "likes_model.joblib"
COMMENTS_MODEL_PATH = MODELS_DIR / "comments_model.joblib"
METADATA_PATH = MODELS_DIR / "model_metadata.json"


def load_artifacts() -> tuple[Any, Any, dict[str, Any]]:
    if not LIKES_MODEL_PATH.exists() or not COMMENTS_MODEL_PATH.exists():
        raise FileNotFoundError(
            "Trained models not found in ml/models/. Run ml/src/train.py first."
        )
    likes_model = joblib.load(LIKES_MODEL_PATH)
    comments_model = joblib.load(COMMENTS_MODEL_PATH)
    metadata = (
        json.loads(METADATA_PATH.read_text(encoding="utf-8"))
        if METADATA_PATH.exists()
        else {}
    )
    return likes_model, comments_model, metadata


def predict_engagement(user_followers: int, sponsored: int) -> dict[str, Any]:
    """Predict expected likes and comments for a post given followers and sponsored flag."""
    if user_followers < 0:
        raise ValueError("user_followers must be >= 0.")
    if sponsored not in (0, 1):
        raise ValueError("sponsored must be 0 (unsponsored) or 1 (sponsored).")

    likes_model, comments_model, metadata = load_artifacts()
    input_df = pd.DataFrame(
        [{"user_followers": int(user_followers), "sponsored": int(sponsored)}]
    )
    X = build_features(input_df)

    pred_likes = float(np.clip(likes_model.predict(X)[0], 0.0, None))
    pred_comments = float(np.clip(comments_model.predict(X)[0], 0.0, None))

    return {
        "inputs": {
            "user_followers": int(user_followers),
            "sponsored": int(sponsored),
        },
        "predictions": {
            "predicted_likes": round(pred_likes, 2),
            "predicted_comments": round(pred_comments, 2),
        },
        "models_used": {
            "likes": metadata.get("targets", {}).get("likes", {}).get("best_model"),
            "comments": metadata.get("targets", {}).get("comments", {}).get("best_model"),
        },
        "scope_note": (
            "Predicts expected post likes and comments only (not views, reach, "
            "conversions, or ROI, and does not imply causal sponsorship effects)."
        ),
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Predict Instagram post likes and comments with SpendWise AI models."
    )
    parser.add_argument(
        "--followers", type=int, required=True, help="Creator follower count (>= 0)"
    )
    parser.add_argument(
        "--sponsored",
        type=int,
        choices=[0, 1],
        required=True,
        help="1 for sponsored post pattern, 0 for unsponsored post pattern",
    )
    args = parser.parse_args()

    result = predict_engagement(user_followers=args.followers, sponsored=args.sponsored)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
