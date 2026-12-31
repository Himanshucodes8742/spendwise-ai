"""ML model loading and inference service for SpendWise AI."""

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
    """Singleton-style service that loads trained ML models once and serves predictions."""

    def __init__(self) -> None:
        self._likes_model: Any | None = None
        self._comments_model: Any | None = None
        self._build_features: Any | None = None
        self._feature_columns: list[str] | None = None
        self._loaded: bool = False

    @property
    def is_loaded(self) -> bool:
        return self._loaded

    def load_models(self) -> None:
        """Load feature engineering module and both trained models once."""
        if self._loaded:
            return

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

    def predict(self, user_followers: int, sponsored: int) -> dict[str, float]:
        """Compute non-negative rounded predictions for likes and comments."""
        if not self._loaded:
            self.load_models()

        if (
            self._likes_model is None
            or self._comments_model is None
            or self._build_features is None
            or self._feature_columns is None
        ):
            raise RuntimeError("ML models are not initialized.")

        input_df = pd.DataFrame(
            [{"user_followers": int(user_followers), "sponsored": int(sponsored)}]
        )
        features = self._build_features(input_df)[self._feature_columns]

        raw_likes = self._likes_model.predict(features)[0]
        raw_comments = self._comments_model.predict(features)[0]

        predicted_likes = round(float(np.clip(raw_likes, 0.0, None)), 2)
        predicted_comments = round(float(np.clip(raw_comments, 0.0, None)), 2)

        return {
            "predicted_likes": predicted_likes,
            "predicted_comments": predicted_comments,
        }

    def get_model_version(self) -> str:
        """Return active model identifier string from ml/models/model_metadata.json."""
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


ml_service = MLModelService()
