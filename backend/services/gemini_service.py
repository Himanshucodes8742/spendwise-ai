"""Reusable Google Gemini backend service for SpendWise AI."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import TypeVar

from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel

from schemas import (
    CampaignAnalyzeRequest,
    CampaignAnalyzeResponse,
    GeminiAnalysisPayload,
    MLContextSummary,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]
ENV_PATH = BACKEND_DIR / ".env"
DEFAULT_MODEL = "gemini-3.5-flash-lite"
DEFAULT_TIMEOUT_MS = 30000

T = TypeVar("T", bound=BaseModel)


class GeminiServiceError(Exception):
    """Base exception for Gemini service failures."""


class GeminiConfigError(GeminiServiceError):
    """Raised when GEMINI_API_KEY is missing or still set to a placeholder."""


class GeminiAuthError(GeminiServiceError):
    """Raised when Gemini rejects the API key."""


class GeminiRateLimitError(GeminiServiceError):
    """Raised when Gemini quota or rate limit is exceeded."""


class GeminiTimeoutError(GeminiServiceError):
    """Raised when a Gemini request times out."""


def _load_api_key() -> str:
    if ENV_PATH.exists():
        load_dotenv(ENV_PATH, override=False)

    api_key = (os.getenv("GEMINI_API_KEY") or "").strip().strip('"').strip("'")
    if not api_key or "your_api_key" in api_key.lower():
        raise GeminiConfigError(
            "GEMINI_API_KEY is not configured in backend/.env."
        )
    return api_key


def _classify_api_error(exc: Exception) -> GeminiServiceError:
    message = str(exc)
    upper = message.upper()
    code = getattr(exc, "code", None)

    if code in (401, 403) or "API_KEY_INVALID" in upper or "PERMISSION_DENIED" in upper:
        return GeminiAuthError(
            "Gemini API rejected the configured credentials. Verify GEMINI_API_KEY in backend/.env."
        )
    if code == 429 or "RESOURCE_EXHAUSTED" in upper or "RATE" in upper or "QUOTA" in upper:
        return GeminiRateLimitError(
            "Gemini API rate limit or quota reached. Please wait a moment and try again."
        )
    if code in (408, 504) or "DEADLINE_EXCEEDED" in upper or "TIMEOUT" in upper:
        return GeminiTimeoutError(
            "Gemini API request timed out. Please try again."
        )
    return GeminiServiceError(
        "Gemini API failed to complete the analysis request."
    )


class GeminiService:
    """Wrapper around Google's official google-genai SDK."""

    def __init__(
        self,
        model_name: str = DEFAULT_MODEL,
        timeout_ms: int = DEFAULT_TIMEOUT_MS,
    ) -> None:
        self.model_name = model_name
        self.timeout_ms = timeout_ms

    def _create_client(self) -> genai.Client:
        api_key = _load_api_key()
        return genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=self.timeout_ms),
        )

    def generate_structured_json(
        self,
        prompt: str,
        response_schema: type[T],
        system_instruction: str,
    ) -> T:
        """Generate structured JSON validated against a Pydantic schema."""
        client = self._create_client()
        config = types.GenerateContentConfig(
            temperature=0.3,
            system_instruction=system_instruction,
            response_mime_type="application/json",
            response_schema=response_schema,
        )

        try:
            response = client.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=config,
            )
        except TimeoutError as exc:
            raise GeminiTimeoutError("Gemini API request timed out.") from exc
        except genai_errors.APIError as exc:
            raise _classify_api_error(exc) from exc
        except Exception as exc:
            if "timeout" in str(exc).lower() or "timed out" in str(exc).lower():
                raise GeminiTimeoutError("Gemini API request timed out.") from exc
            raise _classify_api_error(exc) from exc

        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, response_schema):
            return parsed

        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise GeminiServiceError("Gemini returned an empty response.")

        try:
            data = json.loads(raw_text)
            return response_schema.model_validate(data)
        except Exception as exc:
            raise GeminiServiceError(
                "Gemini returned malformed structured output."
            ) from exc

    def analyze_campaign(self, payload: CampaignAnalyzeRequest) -> CampaignAnalyzeResponse:
        """Generate campaign intelligence and AI Decision Council output grounded in ML estimates."""
        system_instruction = (
            "You are SpendWise AI's senior influencer marketing strategy council. "
            "Always provide practical, specific, honest strategic guidance in Indian Rupees (INR) "
            "when discussing budget. "
            "CRITICAL GROUNDING RULES: "
            "1. Use ONLY the provided ML-predicted likes and ML-predicted comments as engagement estimates. "
            "2. NEVER invent, estimate, or fabricate views, reach, impressions, click-through rates, conversions, or ROI numbers. "
            "3. Clearly frame your output as strategic guidance rather than guaranteed performance."
        )

        sponsorship_label = "Sponsored (1)" if payload.sponsored == 1 else "Unsponsored (0)"
        prompt = (
            "Analyze the following influencer campaign brief and generate both:\n"
            "(A) Structured campaign intelligence across all 7 required fields, and\n"
            "(B) An AI Decision Council with exactly 3 members: "
            "'Growth Strategist', 'Risk & Brand Fit Auditor', and 'Budget Optimizer'.\n\n"
            "CAMPAIGN BRIEF:\n"
            f"- Campaign Name: {payload.campaign_name}\n"
            f"- Category: {payload.category}\n"
            f"- Objective: {payload.objective}\n"
            f"- Product Description: {payload.product_description}\n"
            f"- Target Audience: {payload.target_audience}\n"
            f"- Total Budget (INR): {payload.budget_inr:,.0f}\n"
            f"- Duration: {payload.duration}\n"
            f"- Preferred Creator Tier: {payload.creator_type}\n"
            f"- Risk Preference: {payload.risk_preference}\n"
            f"- Additional Instructions: {payload.instructions or 'None provided'}\n\n"
            "ACTUAL ML MODEL ENGAGEMENT ESTIMATES (for a single post with these inputs):\n"
            f"- Influencer Followers: {payload.user_followers:,}\n"
            f"- Post Sponsorship Type: {sponsorship_label}\n"
            f"- ML-Predicted Likes: {payload.predicted_likes}\n"
            f"- ML-Predicted Comments: {payload.predicted_comments}\n\n"
            "Remember: do NOT claim sponsorship causes engagement changes, and do NOT invent "
            "views, reach, conversions, or ROI numbers."
        )

        result = self.generate_structured_json(
            prompt=prompt,
            response_schema=GeminiAnalysisPayload,
            system_instruction=system_instruction,
        )

        return CampaignAnalyzeResponse(
            ml_context=MLContextSummary(
                user_followers=payload.user_followers,
                sponsored=payload.sponsored,
                predicted_likes=round(float(payload.predicted_likes), 2),
                predicted_comments=round(float(payload.predicted_comments), 2),
                source="SpendWise ML Model (likes & comments only)",
            ),
            analysis=result.analysis,
            decision_council=result.decision_council,
            model_used=self.model_name,
            disclaimer=(
                "Engagement counts (likes and comments) are ML-generated estimates from "
                "follower count and sponsorship status. Strategic recommendations are "
                "generated by Gemini AI and do not estimate views, reach, conversions, or ROI."
            ),
        )


gemini_service = GeminiService()
