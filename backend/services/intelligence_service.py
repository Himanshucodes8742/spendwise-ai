"""Backend service wrapper for InfluEmo Content Intelligence & Portfolio Optimizer."""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path
from typing import Any

from services.ml_service import ml_service

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ML_SRC_DIR = PROJECT_ROOT / "ml" / "src"


def _import_ml_module(module_name: str, filename: str) -> Any:
    if module_name in sys.modules:
        return sys.modules[module_name]
    path = ML_SRC_DIR / filename
    if not path.exists():
        raise FileNotFoundError(f"Required ML module not found: {path}")
    spec = importlib.util.spec_from_file_location(module_name, path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Could not create module spec for {path}")
    mod = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = mod
    spec.loader.exec_module(mod)
    return mod


_emotion_mod = _import_ml_module("spendwise_emotion_intel", "emotion_intelligence.py")
_optimizer_mod = _import_ml_module("spendwise_portfolio_opt", "portfolio_optimizer.py")


class IntelligenceService:
    """Provides Content/Emotion Intelligence and Portfolio Optimization via cached ML models."""

    def get_influemo_profiles(self) -> dict[str, Any]:
        return _emotion_mod.load_influemo_profiles()

    def analyze_content_resonance(
        self,
        category: str,
        objective: str,
        product_description: str,
        target_audience: str = "",
        instructions: str = "",
    ) -> dict[str, Any]:
        return _emotion_mod.analyze_campaign_content_resonance(
            category=category,
            objective=objective,
            product_description=product_description,
            target_audience=target_audience,
            instructions=instructions,
        )

    def get_synthetic_demo_candidates(self) -> list[dict[str, Any]]:
        return list(_optimizer_mod.SYNTHETIC_DEMO_CANDIDATES)

    def optimize_portfolio(
        self,
        total_budget_inr: float,
        objective: str,
        candidates: list[dict[str, Any]],
        min_creators: int = 1,
        max_creators: int | None = None,
        required_tiers: list[str] | None = None,
        tier_max_counts: dict[str, int] | None = None,
        model_version: str = "v2",
        is_synthetic_demo: bool = False,
    ) -> dict[str, Any]:
        likes_model, comments_model, resolved_version = ml_service.get_pair(model_version)
        return _optimizer_mod.optimize_creator_portfolio(
            total_budget_inr=total_budget_inr,
            objective=objective,
            candidates=candidates,
            min_creators=min_creators,
            max_creators=max_creators,
            required_tiers=required_tiers,
            tier_max_counts=tier_max_counts,
            model_version=model_version,
            is_synthetic_demo=is_synthetic_demo,
            likes_model=likes_model,
            comments_model=comments_model,
            resolved_version=resolved_version,
        )


intelligence_service = IntelligenceService()
