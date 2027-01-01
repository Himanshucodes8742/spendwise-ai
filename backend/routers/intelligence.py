"""Adaptive Campaign Intelligence API routes: Content Emotion Analysis & Portfolio Optimizer."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, status

from schemas import ContentAnalyzeRequest, PortfolioOptimizeRequest
from services.intelligence_service import intelligence_service
from services.ml_service import ml_service

router = APIRouter(tags=["Adaptive Intelligence"])


@router.get("/api/intelligence/overview")
def get_intelligence_overview() -> dict[str, Any]:
    """Return InfluEmo corpus emotion profiles and Zenodo V1 vs V2 ML evaluation summary."""
    try:
        influemo_profiles = intelligence_service.get_influemo_profiles()
        ml_evaluation = ml_service.get_v2_evaluation_summary()
        return {
            "influemo_profiles": influemo_profiles,
            "ml_evaluation": ml_evaluation,
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not load intelligence overview: {exc}",
        ) from exc


@router.post("/api/content/analyze")
def analyze_content_resonance(payload: ContentAnalyzeRequest) -> dict[str, Any]:
    """Score a campaign brief's emotion profile & resonance against InfluEmo benchmarks."""
    try:
        return intelligence_service.analyze_content_resonance(
            category=payload.category,
            objective=payload.objective,
            product_description=payload.product_description,
            target_audience=payload.target_audience,
            instructions=payload.instructions,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Content resonance analysis failed: {exc}",
        ) from exc


@router.get("/api/optimizer/demo-candidates")
def get_demo_candidates() -> dict[str, Any]:
    """Return explicitly labeled synthetic demonstration candidates (never real pricing quotes)."""
    return {
        "is_synthetic_demo": True,
        "pricing_note": (
            "Synthetic demonstration creator fees only — replace with real creator quotes "
            "or enter custom candidates before finalizing campaign spend."
        ),
        "candidates": intelligence_service.get_synthetic_demo_candidates(),
    }


@router.post("/api/optimizer/portfolio")
def optimize_portfolio(payload: PortfolioOptimizeRequest) -> dict[str, Any]:
    """Run exact constrained 0-1 branch-and-bound creator portfolio optimization."""
    try:
        return intelligence_service.optimize_portfolio(
            total_budget_inr=payload.total_budget_inr,
            objective=payload.objective,
            candidates=[c.model_dump() for c in payload.candidates],
            min_creators=payload.min_creators,
            max_creators=payload.max_creators,
            required_tiers=payload.required_tiers,
            tier_max_counts=payload.tier_max_counts,
            model_version=payload.model_version,
            is_synthetic_demo=payload.is_synthetic_demo,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Portfolio optimization failed: {exc}",
        ) from exc
