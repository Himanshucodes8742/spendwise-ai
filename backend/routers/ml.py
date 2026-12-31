"""ML prediction API routes."""

from fastapi import APIRouter, HTTPException, status

from schemas import MLPredictRequest, MLPredictResponse
from services.ml_service import ml_service

router = APIRouter(prefix="/api/ml", tags=["ML"])


@router.post("/predict", response_model=MLPredictResponse)
def predict_engagement(payload: MLPredictRequest) -> MLPredictResponse:
    """Predict expected Instagram post likes and comments from follower count and sponsored flag."""
    try:
        result = ml_service.predict(
            user_followers=payload.user_followers,
            sponsored=payload.sponsored,
        )
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML model artifacts are unavailable.",
        ) from exc
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate engagement prediction.",
        ) from exc

    return MLPredictResponse(**result)
