"""Gemini AI campaign analysis API routes."""

from fastapi import APIRouter, HTTPException, status

from schemas import CampaignAnalyzeRequest, CampaignAnalyzeResponse
from services.gemini_service import (
    GeminiAuthError,
    GeminiConfigError,
    GeminiRateLimitError,
    GeminiServiceError,
    GeminiTimeoutError,
    GeminiUnavailableError,
    GeminiValidationError,
    gemini_service,
)

router = APIRouter(prefix="/api/ai", tags=["AI"])


@router.post("/analyze-campaign", response_model=CampaignAnalyzeResponse)
def analyze_campaign(payload: CampaignAnalyzeRequest) -> CampaignAnalyzeResponse:
    """Analyze a campaign brief + ML engagement predictions using Google Gemini."""
    try:
        return gemini_service.analyze_campaign(payload)
    except GeminiConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except GeminiAuthError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    except GeminiRateLimitError as exc:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(exc),
        ) from exc
    except GeminiTimeoutError as exc:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(exc),
        ) from exc
    except GeminiUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except (GeminiValidationError, GeminiServiceError) as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
