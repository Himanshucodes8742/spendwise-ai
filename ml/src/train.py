"""Phase D: Train and evaluate likes & comments models with creator-grouped splitting."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import TransformedTargetRegressor
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.model_selection import GroupShuffleSplit

SRC_DIR = Path(__file__).resolve().parent
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from evaluation import evaluate_model_predictions
from feature_engineering import (
    FEATURE_COLUMNS,
    SKIPPED_FEATURES_RATIONALE,
    TARGET_COLUMNS,
    build_features,
)

PROJECT_ROOT = SRC_DIR.parent.parent
PROCESSED_PATH = PROJECT_ROOT / "ml" / "data" / "processed" / "creator_posts.csv"
MODELS_DIR = PROJECT_ROOT / "ml" / "models"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"
EVALUATION_REPORT_PATH = REPORTS_DIR / "evaluation_report.json"
METADATA_PATH = MODELS_DIR / "model_metadata.json"

RANDOM_STATE = 42
TEST_SIZE = 0.2


def build_candidate_models(random_state: int = RANDOM_STATE) -> dict[str, Any]:
    return {
        "median_baseline": DummyRegressor(strategy="median"),
        "random_forest": TransformedTargetRegressor(
            regressor=RandomForestRegressor(
                n_estimators=150,
                max_depth=10,
                min_samples_leaf=15,
                random_state=random_state,
                n_jobs=-1,
            ),
            func=np.log1p,
            inverse_func=np.expm1,
        ),
        "hist_gradient_boosting": TransformedTargetRegressor(
            regressor=HistGradientBoostingRegressor(
                loss="squared_error",
                max_iter=200,
                max_depth=6,
                min_samples_leaf=20,
                learning_rate=0.05,
                random_state=random_state,
            ),
            func=np.log1p,
            inverse_func=np.expm1,
        ),
    }


def run_training() -> dict[str, Any]:
    if not PROCESSED_PATH.exists():
        raise FileNotFoundError(
            f"Processed dataset not found at {PROCESSED_PATH}. Run preprocessing.py first."
        )

    df = pd.read_csv(PROCESSED_PATH, dtype={"id": "string", "user_id": "string"})
    X = build_features(df)

    # Creator-grouped split so no user_id appears in both train and test sets
    splitter = GroupShuffleSplit(n_splits=1, test_size=TEST_SIZE, random_state=RANDOM_STATE)
    train_idx, test_idx = next(splitter.split(X, groups=df["user_id"]))

    train_df = df.iloc[train_idx].reset_index(drop=True)
    test_df = df.iloc[test_idx].reset_index(drop=True)
    X_train = X.iloc[train_idx].reset_index(drop=True)
    X_test = X.iloc[test_idx].reset_index(drop=True)

    train_creators = set(train_df["user_id"].astype(str))
    test_creators = set(test_df["user_id"].astype(str))
    overlap = train_creators & test_creators
    if overlap:
        raise RuntimeError(f"Creator leakage detected: {len(overlap)} overlapping creators.")

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    evaluation_report: dict[str, Any] = {
        "random_state": RANDOM_STATE,
        "split_strategy": "GroupShuffleSplit by user_id (creator-grouped)",
        "test_size": TEST_SIZE,
        "dataset_split": {
            "train_rows": int(len(train_df)),
            "test_rows": int(len(test_df)),
            "train_unique_creators": int(len(train_creators)),
            "test_unique_creators": int(len(test_creators)),
            "creator_overlap_count": int(len(overlap)),
            "test_sponsored_rows": int((test_df["sponsored"] == 1).sum()),
            "test_unsponsored_rows": int((test_df["sponsored"] == 0).sum()),
        },
        "features_used": FEATURE_COLUMNS,
        "excluded_features_rationale": SKIPPED_FEATURES_RATIONALE,
        "selection_criterion": "Lowest overall test MAE (RMSE as tiebreaker)",
        "targets": {},
        "scope_and_limitations": [
            "Models predict expected post likes and comments based solely on follower count and sponsored label.",
            "Models do NOT predict views, reach, impressions, conversions, or ROI.",
            "Results reflect statistical patterns in the Zenodo sample and do NOT imply sponsorship causes engagement changes.",
        ],
    }

    best_models_summary: dict[str, Any] = {}

    for target in TARGET_COLUMNS:
        y_train = train_df[target]
        y_test = test_df[target]

        candidates = build_candidate_models(RANDOM_STATE)
        target_results: dict[str, Any] = {}
        best_name = None
        best_model = None
        best_score = None

        for model_name, model in candidates.items():
            model.fit(X_train, y_train)
            raw_preds = model.predict(X_test)
            metrics = evaluate_model_predictions(
                y_true=y_test,
                y_pred=raw_preds,
                sponsored_mask=test_df["sponsored"],
            )
            target_results[model_name] = metrics

            score = (metrics["overall"]["mae"], metrics["overall"]["rmse"])
            if best_score is None or score < best_score:
                best_score = score
                best_name = model_name
                best_model = model

        model_path = MODELS_DIR / f"{target}_model.joblib"
        joblib.dump(best_model, model_path, compress=3)

        evaluation_report["targets"][target] = {
            "best_model": best_name,
            "saved_model_path": str(model_path.relative_to(PROJECT_ROOT)),
            "models": target_results,
        }
        best_models_summary[target] = {
            "best_model": best_name,
            "model_path": str(model_path.relative_to(PROJECT_ROOT)),
            "overall_test_metrics": target_results[best_name]["overall"],
        }

    EVALUATION_REPORT_PATH.write_text(
        json.dumps(evaluation_report, indent=2), encoding="utf-8"
    )

    metadata = {
        "random_state": RANDOM_STATE,
        "feature_columns": FEATURE_COLUMNS,
        "targets": best_models_summary,
        "scope_note": (
            "Predicts expected post likes and comments only; does not predict "
            "views, reach, conversions, or ROI."
        ),
    }
    METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    return evaluation_report


def main() -> None:
    report = run_training()
    print("=== PHASE D: TRAINING & EVALUATION COMPLETE ===")
    for target, info in report["targets"].items():
        print(f"\nTarget: {target} (Best: {info['best_model']})")
        for model_name, metrics in info["models"].items():
            ov = metrics["overall"]
            sp = metrics["sponsored"]
            un = metrics["unsponsored"]
            print(
                f"  - {model_name:22s} | "
                f"Overall: MAE={ov['mae']:.2f}, RMSE={ov['rmse']:.2f}, R2={ov['r2']:.4f} | "
                f"Sponsored: MAE={sp['mae']:.2f}, R2={sp['r2']:.4f} | "
                f"Unsponsored: MAE={un['mae']:.2f}, R2={un['r2']:.4f}"
            )


if __name__ == "__main__":
    main()
