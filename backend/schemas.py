"""Pydantic request and response schemas for SpendWise AI backend."""

from typing import Literal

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
    model_used: str
    disclaimer: str
