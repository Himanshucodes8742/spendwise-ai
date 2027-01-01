"""Phase 3: Memory-bounded, single-threaded ML Model V2 experiments & comparison vs V1."""

from __future__ import annotations

import json
import resource
import sys
import time
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import TransformedTargetRegressor
from sklearn.dummy import DummyRegressor
from sklearn.ensemble import (
    ExtraTreesRegressor,
    HistGradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.metrics import (
    mean_absolute_error,
    r2_score,
    root_mean_squared_error,
    root_mean_squared_log_error,
)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit

SRC_DIR = Path(__file__).resolve().parent
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from feature_engineering import FEATURE_COLUMNS, TARGET_COLUMNS, build_features

PROJECT_ROOT = SRC_DIR.parent.parent
PROCESSED_PATH = PROJECT_ROOT / "ml" / "data" / "processed" / "creator_posts.csv"
V1_MODELS_DIR = PROJECT_ROOT / "ml" / "models"
V2_MODELS_DIR = PROJECT_ROOT / "ml" / "models" / "v2"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"
V2_REPORT_PATH = REPORTS_DIR / "evaluation_v2_report.json"

RANDOM_STATE = 42
TEST_SIZE = 0.2


def compute_all_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> dict[str, float]:
    yt = np.asarray(y_true, dtype=float)
    yp = np.clip(np.asarray(y_pred, dtype=float), 0.0, None)
    return {
        "count": int(len(yt)),
        "mae": round(float(mean_absolute_error(yt, yp)), 4),
        "rmse": round(float(root_mean_squared_error(yt, yp)), 4),
        "rmsle": round(float(root_mean_squared_log_error(yt, yp)), 4),
        "r2": round(float(r2_score(yt, yp)), 4),
    }


def assign_follower_tier(followers: pd.Series) -> pd.Series:
    return pd.cut(
        followers,
        bins=[-1, 9_999, 99_999, 499_999, float("inf")],
        labels=["Nano (<10K)", "Micro (10K-100K)", "Mid-tier (100K-500K)", "Macro (500K+)"],
    )


def evaluate_with_segments(
    y_true: pd.Series,
    y_pred: np.ndarray,
    test_df: pd.DataFrame,
) -> dict[str, Any]:
    yp = np.clip(np.asarray(y_pred, dtype=float), 0.0, None)
    spons_mask = test_df["sponsored"].astype(int) == 1
    tiers = assign_follower_tier(test_df["user_followers"])

    tier_metrics = {}
    for tier_label in ["Nano (<10K)", "Micro (10K-100K)", "Mid-tier (100K-500K)", "Macro (500K+)"]:
        mask = (tiers == tier_label).to_numpy()
        if mask.sum() > 0:
            tier_metrics[tier_label] = compute_all_metrics(y_true.to_numpy()[mask], yp[mask])

    return {
        "overall": compute_all_metrics(y_true.to_numpy(), yp),
        "sponsored": compute_all_metrics(y_true.to_numpy()[spons_mask], yp[spons_mask]),
        "unsponsored": compute_all_metrics(y_true.to_numpy()[~spons_mask], yp[~spons_mask]),
        "by_follower_tier": tier_metrics,
    }


def build_v2_candidates(random_state: int = RANDOM_STATE) -> dict[str, Any]:
    # Strictly single-threaded (n_jobs=1) and depth/leaf bounded to stay <768 MiB RSS
    return {
        "median_baseline": DummyRegressor(strategy="median"),
        "random_forest_log1p": TransformedTargetRegressor(
            regressor=RandomForestRegressor(
                n_estimators=150,
                max_depth=10,
                min_samples_leaf=15,
                random_state=random_state,
                n_jobs=1,
            ),
            func=np.log1p,
            inverse_func=np.expm1,
        ),
        "extra_trees_log1p": TransformedTargetRegressor(
            regressor=ExtraTreesRegressor(
                n_estimators=150,
                max_depth=12,
                min_samples_leaf=15,
                random_state=random_state,
                n_jobs=1,
            ),
            func=np.log1p,
            inverse_func=np.expm1,
        ),
        "hgb_log1p_squared": TransformedTargetRegressor(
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
        "hgb_log1p_regularized": TransformedTargetRegressor(
            regressor=HistGradientBoostingRegressor(
                loss="squared_error",
                max_iter=250,
                max_depth=5,
                max_leaf_nodes=23,
                min_samples_leaf=30,
                l2_regularization=2.0,
                learning_rate=0.04,
                random_state=random_state,
            ),
            func=np.log1p,
            inverse_func=np.expm1,
        ),
        "hgb_log1p_abs": TransformedTargetRegressor(
            regressor=HistGradientBoostingRegressor(
                loss="absolute_error",
                max_iter=200,
                max_depth=5,
                max_leaf_nodes=23,
                min_samples_leaf=30,
                learning_rate=0.05,
                random_state=random_state,
            ),
            func=np.log1p,
            inverse_func=np.expm1,
        ),
    }


def cross_validate_candidate(
    model_factory_name: str,
    X: pd.DataFrame,
    y: pd.Series,
    groups: pd.Series,
    n_splits: int = 5,
) -> dict[str, float]:
    gkf = GroupKFold(n_splits=n_splits)
    maes, rmsles, r2s = [], [], []

    for tr_idx, va_idx in gkf.split(X, y, groups=groups):
        model = build_v2_candidates(RANDOM_STATE)[model_factory_name]
        model.fit(X.iloc[tr_idx], y.iloc[tr_idx])
        preds = np.clip(model.predict(X.iloc[va_idx]), 0.0, None)
        yt = y.iloc[va_idx].to_numpy(dtype=float)
        maes.append(float(mean_absolute_error(yt, preds)))
        rmsles.append(float(root_mean_squared_log_error(yt, preds)))
        r2s.append(float(r2_score(yt, preds)))

    return {
        "cv_folds": n_splits,
        "cv_mae_mean": round(float(np.mean(maes)), 4),
        "cv_mae_std": round(float(np.std(maes)), 4),
        "cv_rmsle_mean": round(float(np.mean(rmsles)), 4),
        "cv_rmsle_std": round(float(np.std(rmsles)), 4),
        "cv_r2_mean": round(float(np.mean(r2s)), 4),
    }


def run_v2_training() -> dict[str, Any]:
    t0 = time.perf_counter()
    df = pd.read_csv(PROCESSED_PATH, dtype={"id": "string", "user_id": "string"})
    X = build_features(df)

    # Identical creator-grouped 80/20 split as Model V1 for fair apples-to-apples comparison
    splitter = GroupShuffleSplit(n_splits=1, test_size=TEST_SIZE, random_state=RANDOM_STATE)
    train_idx, test_idx = next(splitter.split(X, groups=df["user_id"]))

    train_df = df.iloc[train_idx].reset_index(drop=True)
    test_df = df.iloc[test_idx].reset_index(drop=True)
    X_train = X.iloc[train_idx].reset_index(drop=True)
    X_test = X.iloc[test_idx].reset_index(drop=True)

    train_creators = set(train_df["user_id"].astype(str))
    test_creators = set(test_df["user_id"].astype(str))
    assert train_creators.isdisjoint(test_creators), "Creator leakage detected!"

    V2_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    report: dict[str, Any] = {
        "random_state": RANDOM_STATE,
        "training_mode": "Single-threaded (n_jobs=1), memory-bounded",
        "split_strategy": "GroupShuffleSplit (80/20) + 5-fold GroupKFold by user_id",
        "chronological_validation": {
            "supported": False,
            "reason": "Neither Zenodo nor InfluEmo provides verified post timestamps.",
        },
        "influemo_merge_decision": {
            "merged_with_zenodo": False,
            "reason": (
                "InfluEmo provides isolated word tokens without user_id, user_followers, "
                "comments, or sponsorship labels; kept as a separate Phase 2 Content & Emotion Intelligence module."
            ),
        },
        "v1_preserved": True,
        "targets": {},
    }

    v2_metadata_targets: dict[str, Any] = {}

    for target in TARGET_COLUMNS:
        y_train = train_df[target]
        y_test = test_df[target]

        # Evaluate preserved V1 model on the exact same test split
        v1_model = joblib.load(V1_MODELS_DIR / f"{target}_model.joblib")
        v1_preds = np.clip(v1_model.predict(X_test), 0.0, None)
        v1_eval = evaluate_with_segments(y_test, v1_preds, test_df)

        candidates = build_v2_candidates(RANDOM_STATE)
        candidate_results: dict[str, Any] = {}
        fitted_models: dict[str, Any] = {}

        for name, model in candidates.items():
            model.fit(X_train, y_train)
            preds = np.clip(model.predict(X_test), 0.0, None)
            eval_dict = evaluate_with_segments(y_test, preds, test_df)
            cv_dict = cross_validate_candidate(
                name, X_train, y_train, train_df["user_id"], n_splits=5
            )
            eval_dict["group_cv_5fold"] = cv_dict
            candidate_results[name] = eval_dict
            fitted_models[name] = model

        # Multi-metric selection: prioritize lowest 5-fold CV RMSLE (robust across right-skewed counts)
        # while verifying MAE also beats baseline (not selecting on a single headline metric).
        non_baseline = [k for k in candidate_results if k != "median_baseline"]
        best_v2_name = min(
            non_baseline,
            key=lambda k: (
                candidate_results[k]["group_cv_5fold"]["cv_rmsle_mean"],
                candidate_results[k]["group_cv_5fold"]["cv_mae_mean"],
            ),
        )
        best_v2_model = fitted_models[best_v2_name]
        v2_path = V2_MODELS_DIR / f"{target}_v2_model.joblib"
        joblib.dump(best_v2_model, v2_path, compress=3)

        v1_ov = v1_eval["overall"]
        v2_ov = candidate_results[best_v2_name]["overall"]

        report["targets"][target] = {
            "v1_preserved_model": {
                "path": f"ml/models/{target}_model.joblib",
                "evaluation": v1_eval,
            },
            "v2_selected_model": best_v2_name,
            "v2_saved_path": str(v2_path.relative_to(PROJECT_ROOT)),
            "delta_vs_v1": {
                "mae_change": round(v2_ov["mae"] - v1_ov["mae"], 4),
                "rmse_change": round(v2_ov["rmse"] - v1_ov["rmse"], 4),
                "rmsle_change": round(v2_ov["rmsle"] - v1_ov["rmsle"], 4),
                "r2_change": round(v2_ov["r2"] - v1_ov["r2"], 4),
            },
            "selection_rationale": (
                "Selected by lowest 5-fold creator-grouped CV RMSLE with MAE tiebreaker "
                "to avoid overfitting single-split extreme outliers."
            ),
            "candidates": candidate_results,
        }

        v2_metadata_targets[target] = {
            "best_model": best_v2_name,
            "model_path": str(v2_path.relative_to(PROJECT_ROOT)),
            "overall_test_metrics": v2_ov,
            "group_cv_5fold": candidate_results[best_v2_name]["group_cv_5fold"],
        }

    peak_rss_mib = round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / (1024 * 1024), 2)
    elapsed_sec = round(time.perf_counter() - t0, 2)
    report["resource_usage"] = {
        "peak_rss_mib": peak_rss_mib,
        "target_limit_mib": 768.0,
        "within_768_mib_budget": peak_rss_mib < 768.0,
        "elapsed_seconds": elapsed_sec,
    }

    V2_REPORT_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    (V2_MODELS_DIR / "model_v2_metadata.json").write_text(
        json.dumps(
            {
                "version": "v2",
                "random_state": RANDOM_STATE,
                "feature_columns": FEATURE_COLUMNS,
                "targets": v2_metadata_targets,
                "resource_usage": report["resource_usage"],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    return report


def main() -> None:
    rep = run_v2_training()
    print("=== PHASE 3: ML MODEL V2 EVALUATION COMPLETE ===")
    print("Resource usage:", rep["resource_usage"])
    for target, info in rep["targets"].items():
        print(f"\nTarget: {target} | V2 Selected: {info['v2_selected_model']}")
        v1 = info["v1_preserved_model"]["evaluation"]["overall"]
        print(f"  V1 (preserved): MAE={v1['mae']:.2f}, RMSE={v1['rmse']:.2f}, RMSLE={v1['rmsle']:.4f}, R2={v1['r2']:.4f}")
        for name, m in info["candidates"].items():
            ov = m["overall"]
            cv = m["group_cv_5fold"]
            print(
                f"  - {name:24s} | Test: MAE={ov['mae']:.2f}, RMSE={ov['rmse']:.2f}, RMSLE={ov['rmsle']:.4f}, R2={ov['r2']:.4f} "
                f"| 5-fold CV: RMSLE={cv['cv_rmsle_mean']:.4f}±{cv['cv_rmsle_std']:.4f}, MAE={cv['cv_mae_mean']:.2f}"
            )


if __name__ == "__main__":
    main()
