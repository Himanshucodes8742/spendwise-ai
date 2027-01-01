"""Pydantic request and response schemas for SpendWise AI backend."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator


def _reject_boolean(value: object) -> object:
    if isinstance(value, bool):
        raise ValueError("sponsored must be 0 or 1, not a boolean.")
    return value


class MLPredictRequest(BaseModel):
    """Input payload for post engagement prediction."""

    user_followers: StrictInt = Field(
        ...,
        ge=0,
        description="Creator follower count (non-negative integer).",
    )
    sponsored: Literal[0, 1] = Field(
        ...,
        description="Sponsored post indicator (0 for unsponsored, 1 for sponsored).",
    )

    _validate_sponsored = field_validator("sponsored", mode="before")(_reject_boolean)


class MLPredictResponse(BaseModel):
    """Predicted post likes and comments."""

    predicted_likes: float = Field(
        ...,
        ge=0.0,
        description="Predicted post likes rounded to 2 decimal places.",
    )
    predicted_comments: float = Field(
        ...,
        ge=0.0,
        description="Predicted post comments rounded to 2 decimal places.",
    )


class CampaignAnalyzeRequest(BaseModel):
    """Input payload for Gemini AI campaign analysis and Decision Council."""

    model_config = ConfigDict(str_strip_whitespace=True)

    campaign_name: str = Field(default="SpendWise Campaign", min_length=1, max_length=200)
    category: str = Field(default="General", max_length=120)
    objective: str = Field(..., min_length=2, max_length=100)
    product_description: str = Field(..., min_length=5, max_length=3000)
    target_audience: str = Field(..., min_length=3, max_length=1000)
    budget_inr: float = Field(..., gt=0, description="Total campaign budget in INR.")
    duration: str = Field(default="30 Days", max_length=60)
    creator_type: str = Field(default="Micro", max_length=60)
    risk_preference: str = Field(default="Balanced", max_length=60)
    instructions: str = Field(default="", max_length=2000)
    user_followers: StrictInt = Field(..., ge=0)
    sponsored: Literal[0, 1]
    predicted_likes: float = Field(..., ge=0.0)
    predicted_comments: float = Field(..., ge=0.0)
    content_intelligence: dict[str, Any] | None = None
    portfolio_summary: dict[str, Any] | None = None

    _validate_sponsored = field_validator("sponsored", mode="before")(_reject_boolean)


class CampaignIntelligence(BaseModel):
    """Structured Gemini strategic intelligence sections."""

    campaign_strategy: str
    influencer_suitability: str
    audience_targeting: str
    budget_allocation_suggestions: str
    engagement_expectations: str
    campaign_risks: list[str]
    optimization_recommendations: list[str]


class CouncilMemberOpinion(BaseModel):
    """Individual AI Decision Council member viewpoint."""

    role: str
    stance: str
    rationale: str
    action_item: str


class GeminiAnalysisPayload(BaseModel):
    """Structured JSON schema expected directly from Gemini."""

    analysis: CampaignIntelligence
    decision_council: list[CouncilMemberOpinion]


class MLContextSummary(BaseModel):
    """Actual ML predictions passed as grounded context to Gemini."""

    user_followers: int
    sponsored: int
    predicted_likes: float
    predicted_comments: float
    source: str


class CampaignAnalyzeResponse(BaseModel):
    """Full response returned by POST /api/ai/analyze-campaign."""

    ml_context: MLContextSummary
    analysis: CampaignIntelligence
    decision_council: list[CouncilMemberOpinion]
    content_intelligence: dict[str, Any] | None = None
    portfolio_summary: dict[str, Any] | None = None
    model_used: str
    provider_used: str = "gemini"
    fallback_used: bool = False
    fallback_reason: str | None = None
    disclaimer: str


class CampaignCreateRequest(BaseModel):
    """Payload to create or replace a campaign in PostgreSQL."""

    model_config = ConfigDict(str_strip_whitespace=True)

    campaign_name: str = Field(..., min_length=3, max_length=200)
    category: str = Field(default="General", min_length=1, max_length=120)
    objective: str = Field(..., min_length=2, max_length=100)
    product_description: str = Field(..., min_length=5, max_length=3000)
    target_audience: str = Field(..., min_length=3, max_length=1000)
    budget_inr: float = Field(..., gt=0, description="Total campaign budget in INR.")
    duration: str = Field(default="30 Days", min_length=1, max_length=60)
    creator_type: str = Field(default="Micro", min_length=1, max_length=60)
    risk_preference: str = Field(default="Balanced", min_length=1, max_length=60)
    instructions: str = Field(default="", max_length=2000)


class CampaignUpdateRequest(BaseModel):
    """Payload to update an existing campaign in PostgreSQL."""

    model_config = ConfigDict(str_strip_whitespace=True)

    campaign_name: str | None = Field(default=None, min_length=3, max_length=200)
    category: str | None = Field(default=None, min_length=1, max_length=120)
    objective: str | None = Field(default=None, min_length=2, max_length=100)
    product_description: str | None = Field(default=None, min_length=5, max_length=3000)
    target_audience: str | None = Field(default=None, min_length=3, max_length=1000)
    budget_inr: float | None = Field(default=None, gt=0)
    duration: str | None = Field(default=None, min_length=1, max_length=60)
    creator_type: str | None = Field(default=None, min_length=1, max_length=60)
    risk_preference: str | None = Field(default=None, min_length=1, max_length=60)
    instructions: str | None = Field(default=None, max_length=2000)


class MLPredictionRecord(BaseModel):
    """Persisted ML prediction record returned from PostgreSQL."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    campaign_id: UUID
    predicted_likes: float
    predicted_comments: float
    follower_count: int
    sponsored: int
    model_version: str
    created_at: datetime


class AIAnalysisRecord(BaseModel):
    """Persisted Gemini AI analysis record returned from PostgreSQL."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    campaign_id: UUID
    ml_prediction_id: UUID | None
    gemini_model: str
    analysis_json: dict[str, Any]
    decision_council_json: list[dict[str, Any]]
    created_at: datetime


class CampaignRecord(BaseModel):
    """Persisted campaign summary record."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    campaign_name: str
    category: str
    objective: str
    product_description: str
    target_audience: str
    budget_inr: float
    duration: str
    creator_type: str
    risk_preference: str
    instructions: str
    created_at: datetime
    updated_at: datetime


class CampaignDetailRecord(CampaignRecord):
    """Full persisted campaign with prediction and Gemini analysis history."""

    ml_predictions: list[MLPredictionRecord] = Field(default_factory=list)
    ai_analyses: list[AIAnalysisRecord] = Field(default_factory=list)


class CampaignAnalysisCreateRequest(BaseModel):
    """Input to run and persist ML + Gemini analysis for a stored campaign."""

    user_followers: StrictInt = Field(..., ge=0)
    sponsored: Literal[0, 1]
    ml_prediction_id: UUID | None = None
    portfolio_summary: dict[str, Any] | None = None

    _validate_sponsored = field_validator("sponsored", mode="before")(_reject_boolean)


class CampaignAnalysisPersistedResponse(BaseModel):
    """Response when running and persisting an AI analysis for a campaign."""

    prediction: MLPredictionRecord
    analysis_record: AIAnalysisRecord
    ai_response: CampaignAnalyzeResponse


class ContentAnalyzeRequest(BaseModel):
    """Input payload for InfluEmo-backed campaign brief emotion & content resonance."""

    model_config = ConfigDict(str_strip_whitespace=True)

    category: str = Field(default="General", min_length=1, max_length=120)
    objective: str = Field(..., min_length=2, max_length=100)
    product_description: str = Field(..., min_length=5, max_length=3000)
    target_audience: str = Field(default="", max_length=1000)
    instructions: str = Field(default="", max_length=2000)


class CreatorCandidateInput(BaseModel):
    """Manually supplied creator candidate or clearly labeled synthetic demo row."""

    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(..., min_length=1, max_length=120)
    user_followers: StrictInt = Field(..., ge=0)
    cost_inr: float = Field(..., gt=0, description="User-supplied creator cost in INR.")
    sponsored: Literal[0, 1] = 1

    _validate_sponsored = field_validator("sponsored", mode="before")(_reject_boolean)


class PortfolioOptimizeRequest(BaseModel):
    """Constrained multi-creator portfolio optimization request."""

    model_config = ConfigDict(str_strip_whitespace=True)

    total_budget_inr: float = Field(..., gt=0)
    objective: str = Field(default="Engagement", min_length=2, max_length=100)
    candidates: list[CreatorCandidateInput] = Field(..., min_length=1, max_length=24)
    min_creators: StrictInt = Field(default=1, ge=1, le=24)
    max_creators: StrictInt | None = Field(default=None, ge=1, le=24)
    required_tiers: list[str] | None = None
    tier_max_counts: dict[str, StrictInt] | None = None
    model_version: Literal["v1", "v2"] = "v2"
    is_synthetic_demo: bool = False
