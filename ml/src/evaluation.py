"""Phase D: Model evaluation utilities (overall and sponsored/unsponsored slices)."""

from __future__ import annotations

from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error


def compute_regression_metrics(y_true: np.ndarray | pd.Series, y_pred: np.ndarray) -> dict[str, float]:
    y_true_arr = np.asarray(y_true, dtype=float)
    y_pred_arr = np.clip(np.asarray(y_pred, dtype=float), 0.0, None)

    return {
        "count": int(len(y_true_arr)),
        "mae": round(float(mean_absolute_error(y_true_arr, y_pred_arr)), 4),
        "rmse": round(float(root_mean_squared_error(y_true_arr, y_pred_arr)), 4),
        "r2": round(float(r2_score(y_true_arr, y_pred_arr)), 4),
    }


def evaluate_model_predictions(
    y_true: pd.Series,
    y_pred: np.ndarray,
    sponsored_mask: pd.Series,
) -> dict[str, Any]:
    y_pred_clipped = np.clip(np.asarray(y_pred, dtype=float), 0.0, None)
    sponsored_bool = sponsored_mask.astype(int) == 1

    return {
        "overall": compute_regression_metrics(y_true, y_pred_clipped),
        "sponsored": compute_regression_metrics(
            y_true[sponsored_bool], y_pred_clipped[sponsored_bool]
        ),
        "unsponsored": compute_regression_metrics(
            y_true[~sponsored_bool], y_pred_clipped[~sponsored_bool]
        ),
    }
