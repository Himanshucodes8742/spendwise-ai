"""Campaign persistence, ML prediction history, and Gemini analysis history API routes."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import DatabaseConfigError, get_db
from schemas import (
    CampaignAnalysisCreateRequest,
    CampaignAnalysisPersistedResponse,
    CampaignCreateRequest,
    CampaignDetailRecord,
    CampaignRecord,
    CampaignUpdateRequest,
    MLPredictRequest,
    MLPredictionRecord,
)
from services import campaign_service
from services.gemini_service import (
    GeminiAuthError,
    GeminiConfigError,
    GeminiRateLimitError,
    GeminiServiceError,
    GeminiTimeoutError,
    GeminiUnavailableError,
    GeminiValidationError,
)

router = APIRouter(prefix="/api/campaigns", tags=["Campaigns"])


def _handle_db_exception(exc: Exception) -> HTTPException:
    if isinstance(exc, DatabaseConfigError):
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is not configured.",
        )
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Database operation failed.",
    )


def _get_campaign_or_404(
    db: Session, campaign_id: UUID, with_history: bool = False
):
    campaign = campaign_service.get_campaign_by_id(
        db=db, campaign_id=campaign_id, with_history=with_history
    )
    if campaign is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Campaign not found.",
        )
    return campaign


@router.get("", response_model=list[CampaignRecord])
def list_campaigns(db: Session = Depends(get_db)) -> list[CampaignRecord]:
    """List persisted campaigns ordered from newest to oldest."""
    try:
        return campaign_service.list_campaigns(db)
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        raise _handle_db_exception(exc) from exc


@router.get("/{campaign_id}", response_model=CampaignDetailRecord)
def get_campaign(
    campaign_id: UUID, db: Session = Depends(get_db)
) -> CampaignDetailRecord:
    """Fetch a persisted campaign with its ML predictions and Gemini analyses."""
    try:
        return _get_campaign_or_404(db, campaign_id, with_history=True)
    except HTTPException:
        raise
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        raise _handle_db_exception(exc) from exc


@router.post("", response_model=CampaignRecord, status_code=status.HTTP_201_CREATED)
def create_campaign(
    payload: CampaignCreateRequest, db: Session = Depends(get_db)
) -> CampaignRecord:
    """Create and persist a new campaign in PostgreSQL."""
    try:
        return campaign_service.create_campaign(db, payload)
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        db.rollback()
        raise _handle_db_exception(exc) from exc


@router.put("/{campaign_id}", response_model=CampaignRecord)
def update_campaign(
    campaign_id: UUID,
    payload: CampaignUpdateRequest,
    db: Session = Depends(get_db),
) -> CampaignRecord:
    """Update an existing persisted campaign."""
    try:
        campaign = _get_campaign_or_404(db, campaign_id)
        return campaign_service.update_campaign(db, campaign, payload)
    except HTTPException:
        raise
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        db.rollback()
        raise _handle_db_exception(exc) from exc


@router.delete("/{campaign_id}")
def delete_campaign(
    campaign_id: UUID, db: Session = Depends(get_db)
) -> dict[str, str]:
    """Delete a campaign and cascade-delete its predictions and analyses."""
    try:
        campaign = _get_campaign_or_404(db, campaign_id)
        campaign_service.delete_campaign(db, campaign)
        return {"status": "deleted", "id": str(campaign_id)}
    except HTTPException:
        raise
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        db.rollback()
        raise _handle_db_exception(exc) from exc


@router.post(
    "/{campaign_id}/predictions",
    response_model=MLPredictionRecord,
    status_code=status.HTTP_201_CREATED,
)
def run_and_persist_prediction(
    campaign_id: UUID,
    payload: MLPredictRequest,
    db: Session = Depends(get_db),
) -> MLPredictionRecord:
    """Run ML engagement prediction and persist the result for a campaign."""
    try:
        campaign = _get_campaign_or_404(db, campaign_id)
        return campaign_service.create_ml_prediction_for_campaign(
            db=db,
            campaign=campaign,
            user_followers=payload.user_followers,
            sponsored=payload.sponsored,
        )
    except HTTPException:
        raise
    except FileNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="ML model artifacts are unavailable.",
        ) from exc
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        db.rollback()
        raise _handle_db_exception(exc) from exc


@router.post(
    "/{campaign_id}/analyses",
    response_model=CampaignAnalysisPersistedResponse,
    status_code=status.HTTP_201_CREATED,
)
def run_and_persist_analysis(
    campaign_id: UUID,
    payload: CampaignAnalysisCreateRequest,
    db: Session = Depends(get_db),
) -> CampaignAnalysisPersistedResponse:
    """Run (or link) ML prediction + Gemini analysis and persist both to PostgreSQL."""
    try:
        campaign = _get_campaign_or_404(db, campaign_id)
        prediction, analysis_record, ai_response = (
            campaign_service.create_ai_analysis_for_campaign(
                db=db, campaign=campaign, payload=payload
            )
        )
        return CampaignAnalysisPersistedResponse(
            prediction=prediction,
            analysis_record=analysis_record,
            ai_response=ai_response,
        )
    except HTTPException:
        raise
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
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
    except (DatabaseConfigError, SQLAlchemyError) as exc:
        db.rollback()
        raise _handle_db_exception(exc) from exc
