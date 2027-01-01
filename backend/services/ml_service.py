"""ML model loading and inference service for SpendWise AI (V1 preserved + V2 supported)."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[2]
FEATURE_ENGINEERING_PATH = PROJECT_ROOT / "ml" / "src" / "feature_engineering.py"
MODELS_DIR = PROJECT_ROOT / "ml" / "models"
LIKES_MODEL_PATH = MODELS_DIR / "likes_model.joblib"
COMMENTS_MODEL_PATH = MODELS_DIR / "comments_model.joblib"

V2_MODELS_DIR = MODELS_DIR / "v2"
LIKES_V2_MODEL_PATH = V2_MODELS_DIR / "likes_v2_model.joblib"
COMMENTS_V2_MODEL_PATH = V2_MODELS_DIR / "comments_v2_model.joblib"
V2_REPORT_PATH = PROJECT_ROOT / "ml" / "reports" / "evaluation_v2_report.json"


def _load_feature_engineering_module() -> Any:
    """Import ml/src/feature_engineering.py without modifying ml/ or relying on CWD."""
    if not FEATURE_ENGINEERING_PATH.exists():
        raise FileNotFoundError(
            f"Feature engineering module not found at {FEATURE_ENGINEERING_PATH}"
        )
    spec = importlib.util.spec_from_file_location(
        "spendwise_ml_feature_engineering", FEATURE_ENGINEERING_PATH
    )
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not load module spec from {FEATURE_ENGINEERING_PATH}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class MLModelService:
    """Singleton-style service that loads V1 & V2 trained ML models once."""

    def __init__(self) -> None:
        self._likes_model: Any | None = None
        self._comments_model: Any | None = None
        self._likes_v2_model: Any | None = None
        self._comments_v2_model: Any | None = None
        self._build_features: Any | None = None
        self._feature_columns: list[str] | None = None
        self._loaded: bool = False
        self._v2_loaded: bool = False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    @property
    def is_v2_loaded(self) -> bool:
        return self._v2_loaded

    def load_models(self) -> None:
        """Load feature engineering module, V1 models (preserved), and V2 models if present."""
        if not self._loaded:
            if not LIKES_MODEL_PATH.exists():
                raise FileNotFoundError(f"Likes model not found at {LIKES_MODEL_PATH}")
            if not COMMENTS_MODEL_PATH.exists():
                raise FileNotFoundError(
                    f"Comments model not found at {COMMENTS_MODEL_PATH}"
                )

            fe_module = _load_feature_engineering_module()
            self._build_features = fe_module.build_features
            self._feature_columns = list(fe_module.FEATURE_COLUMNS)

            self._likes_model = joblib.load(LIKES_MODEL_PATH)
            self._comments_model = joblib.load(COMMENTS_MODEL_PATH)
            self._loaded = True

        if not self._v2_loaded and LIKES_V2_MODEL_PATH.exists() and COMMENTS_V2_MODEL_PATH.exists():
            self._likes_v2_model = joblib.load(LIKES_V2_MODEL_PATH)
            self._comments_v2_model = joblib.load(COMMENTS_V2_MODEL_PATH)
            self._v2_loaded = True

    def get_pair(self, model_version: str = "v1") -> tuple[Any, Any, str]:
        if not self._loaded:
            self.load_models()
        if model_version == "v2" and self._v2_loaded:
            return (
                self._likes_v2_model,
                self._comments_v2_model,
                "v2 (hgb_log1p_regularized)",
            )
        return (
            self._likes_model,
            self._comments_model,
            "v1 (hist_gradient_boosting)",
        )

    def predict(
        self, user_followers: int, sponsored: int, model_version: str = "v1"
    ) -> dict[str, float]:
        """Compute non-negative rounded predictions for likes and comments."""
        likes_model, comments_model, _ = self.get_pair(model_version)

        if (
            likes_model is None
            or comments_model is None
            or self._build_features is None
            or self._feature_columns is None
        ):
            raise RuntimeError("ML models are not initialized.")

        input_df = pd.DataFrame(
            [{"user_followers": int(user_followers), "sponsored": int(sponsored)}]
        )
        features = self._build_features(input_df)[self._feature_columns]

        raw_likes = likes_model.predict(features)[0]
        raw_comments = comments_model.predict(features)[0]

        predicted_likes = round(float(np.clip(raw_likes, 0.0, None)), 2)
        predicted_comments = round(float(np.clip(raw_comments, 0.0, None)), 2)

        return {
            "predicted_likes": predicted_likes,
            "predicted_comments": predicted_comments,
        }

    def get_model_version(self, version: str = "v1") -> str:
        """Return active model identifier string."""
        if version == "v2" and self._v2_loaded:
            return "v2:hgb_log1p_regularized"
        meta_path = MODELS_DIR / "model_metadata.json"
        if meta_path.exists():
            try:
                data = json.loads(meta_path.read_text(encoding="utf-8"))
                targets = data.get("targets", {})
                likes_m = targets.get("likes", {}).get("best_model", "unknown")
                comments_m = targets.get("comments", {}).get("best_model", "unknown")
                return f"likes:{likes_m}|comments:{comments_m}"
            except Exception:
                pass
        return "hist_gradient_boosting"

    def get_v2_evaluation_summary(self) -> dict[str, Any]:
        if V2_REPORT_PATH.exists():
            return json.loads(V2_REPORT_PATH.read_text(encoding="utf-8"))
        return {}


ml_service = MLModelService()
