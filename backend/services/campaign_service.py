"""Database persistence operations for campaigns, ML predictions, and Gemini analyses."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from models import AIAnalysis, Campaign, MLPrediction
from schemas import (
    CampaignAnalysisCreateRequest,
    CampaignAnalyzeRequest,
    CampaignAnalyzeResponse,
    CampaignCreateRequest,
    CampaignUpdateRequest,
)
from services.gemini_service import gemini_service
from services.ml_service import ml_service


def list_campaigns(db: Session) -> list[Campaign]:
    stmt = select(Campaign).order_by(Campaign.created_at.desc())
    return list(db.scalars(stmt).all())


def get_campaign_by_id(
    db: Session, campaign_id: UUID, with_history: bool = False
) -> Campaign | None:
    stmt = select(Campaign).where(Campaign.id == campaign_id)
    if with_history:
        stmt = stmt.options(
            selectinload(Campaign.ml_predictions),
            selectinload(Campaign.ai_analyses),
        )
    return db.scalars(stmt).first()


def create_campaign(db: Session, payload: CampaignCreateRequest) -> Campaign:
    campaign = Campaign(
        campaign_name=payload.campaign_name,
        category=payload.category,
        objective=payload.objective,
        product_description=payload.product_description,
        target_audience=payload.target_audience,
        budget_inr=float(payload.budget_inr),
        duration=payload.duration,
        creator_type=payload.creator_type,
        risk_preference=payload.risk_preference,
        instructions=payload.instructions,
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)
    return campaign


def update_campaign(
    db: Session, campaign: Campaign, payload: CampaignUpdateRequest
) -> Campaign:
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        if value is not None:
            setattr(campaign, field, value)
    db.commit()
    db.refresh(campaign)
    return campaign


def delete_campaign(db: Session, campaign: Campaign) -> None:
    db.delete(campaign)
    db.commit()


def create_ml_prediction_for_campaign(
    db: Session, campaign: Campaign, user_followers: int, sponsored: int
) -> MLPrediction:
    result = ml_service.predict(user_followers=user_followers, sponsored=sponsored)
    prediction = MLPrediction(
        campaign_id=campaign.id,
        predicted_likes=result["predicted_likes"],
        predicted_comments=result["predicted_comments"],
        follower_count=int(user_followers),
        sponsored=int(sponsored),
        model_version=ml_service.get_model_version(),
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)
    return prediction


def create_ai_analysis_for_campaign(
    db: Session, campaign: Campaign, payload: CampaignAnalysisCreateRequest
) -> tuple[MLPrediction, AIAnalysis, CampaignAnalyzeResponse]:
    prediction: MLPrediction | None = None

    if payload.ml_prediction_id is not None:
        prediction = db.scalars(
            select(MLPrediction).where(
                MLPrediction.id == payload.ml_prediction_id,
                MLPrediction.campaign_id == campaign.id,
            )
        ).first()
        if prediction is None:
            raise LookupError("Referenced ml_prediction_id does not exist for this campaign.")
    else:
        prediction = create_ml_prediction_for_campaign(
            db=db,
            campaign=campaign,
            user_followers=payload.user_followers,
            sponsored=payload.sponsored,
        )

    ai_request = CampaignAnalyzeRequest(
        campaign_name=campaign.campaign_name,
        category=campaign.category,
        objective=campaign.objective,
        product_description=campaign.product_description,
        target_audience=campaign.target_audience,
        budget_inr=campaign.budget_inr,
        duration=campaign.duration,
        creator_type=campaign.creator_type,
        risk_preference=campaign.risk_preference,
        instructions=campaign.instructions,
        user_followers=prediction.follower_count,
        sponsored=prediction.sponsored,
        predicted_likes=prediction.predicted_likes,
        predicted_comments=prediction.predicted_comments,
        portfolio_summary=payload.portfolio_summary,
    )
    campaign_uuid = campaign.id
    prediction_uuid = prediction.id

    # Release the Neon DB connection before waiting on external Gemini HTTP latency
    db.close()

    ai_response = gemini_service.analyze_campaign(ai_request)

    persisted_analysis_json = ai_response.analysis.model_dump()
    if ai_response.content_intelligence is not None:
        persisted_analysis_json["content_intelligence"] = ai_response.content_intelligence
    if ai_response.portfolio_summary is not None:
        persisted_analysis_json["portfolio_evidence"] = ai_response.portfolio_summary
    persisted_analysis_json["llm_attribution"] = {
        "provider_used": ai_response.provider_used,
        "model_used": ai_response.model_used,
        "fallback_used": ai_response.fallback_used,
        "fallback_reason": ai_response.fallback_reason,
    }

    analysis_record = AIAnalysis(
        campaign_id=campaign_uuid,
        ml_prediction_id=prediction_uuid,
        gemini_model=ai_response.model_used,
        analysis_json=persisted_analysis_json,
        decision_council_json=[
            item.model_dump() for item in ai_response.decision_council
        ],
    )
    db.add(analysis_record)
    db.commit()
    db.refresh(analysis_record)
    return prediction, analysis_record, ai_response
