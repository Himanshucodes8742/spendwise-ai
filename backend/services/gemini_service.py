"""Reusable Google Gemini backend service for SpendWise AI."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Protocol, TypeVar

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
from services.groq_service import (
    GroqAuthError,
    GroqConfigError,
    GroqRateLimitError,
    GroqService,
    GroqServiceError,
    GroqTimeoutError,
    GroqUnavailableError,
    GroqValidationError,
    groq_service,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]
ENV_PATH = BACKEND_DIR / ".env"
DEFAULT_MODEL = "gemini-3.5-flash-lite"
DEFAULT_TIMEOUT_MS = 30000

T = TypeVar("T", bound=BaseModel)


class StructuredLLMProvider(Protocol):
    """Provider interface allowing equivalent structured analysis via Gemini or Groq."""

    model_name: str

    def generate_structured_json(
        self,
        prompt: str,
        response_schema: type[T],
        system_instruction: str,
    ) -> T: ...


class GeminiServiceError(Exception):
    """Base exception for Gemini / orchestrated LLM service failures."""


class GeminiConfigError(GeminiServiceError):
    """Raised when GEMINI_API_KEY is missing or still set to a placeholder."""


class GeminiAuthError(GeminiServiceError):
    """Raised when the active LLM provider rejects the API key."""


class GeminiRateLimitError(GeminiServiceError):
    """Raised when LLM quota or rate limit is exceeded."""


class GeminiTimeoutError(GeminiServiceError):
    """Raised when an LLM request times out."""


class GeminiUnavailableError(GeminiServiceError):
    """Raised when the upstream LLM service is temporarily unavailable (e.g., HTTP 503)."""


class GeminiValidationError(GeminiServiceError):
    """Raised when structured output fails schema validation."""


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
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)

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
    if (
        code in (500, 502, 503)
        or "UNAVAILABLE" in upper
        or "OVERLOADED" in upper
        or "SERVICE_UNAVAILABLE" in upper
        or "CONNECTION" in upper
    ):
        return GeminiUnavailableError(
            "Gemini API is temporarily unavailable."
        )
    return GeminiServiceError(
        "Gemini API failed to complete the analysis request."
    )


class GeminiService:
    """Primary Gemini provider with gated optional Groq fallback on retryable transient errors."""

    def __init__(
        self,
        model_name: str = DEFAULT_MODEL,
        timeout_ms: int = DEFAULT_TIMEOUT_MS,
        fallback_provider: GroqService | None = None,
    ) -> None:
        self.model_name = model_name
        self.timeout_ms = timeout_ms
        self.fallback_provider = fallback_provider or groq_service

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
            if isinstance(exc, ConnectionError):
                raise GeminiUnavailableError(
                    "Gemini API upstream connection failed."
                ) from exc
            raise _classify_api_error(exc) from exc

        parsed = getattr(response, "parsed", None)
        if isinstance(parsed, response_schema):
            return parsed

        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise GeminiValidationError("Gemini returned an empty response.")

        try:
            data = json.loads(raw_text)
            return response_schema.model_validate(data)
        except Exception as exc:
            raise GeminiValidationError(
                "Gemini returned malformed structured output."
            ) from exc

    def analyze_campaign(self, payload: CampaignAnalyzeRequest) -> CampaignAnalyzeResponse:
        """Generate campaign intelligence & Decision Council grounded in ML, InfluEmo, and Portfolio evidence."""
        from services.intelligence_service import intelligence_service

        content_intel = payload.content_intelligence
        if content_intel is None:
            content_intel = intelligence_service.analyze_content_resonance(
                category=payload.category,
                objective=payload.objective,
                product_description=payload.product_description,
                target_audience=payload.target_audience,
                instructions=payload.instructions,
            )

        portfolio_ev = payload.portfolio_summary

        system_instruction = (
            "You are SpendWise AI's senior Adaptive Campaign Intelligence Council. "
            "Always provide practical, specific, honest strategic guidance in Indian Rupees (INR) "
            "when discussing budget. "
            "CRITICAL GROUNDING RULES: "
            "1. Treat ML-predicted likes/comments, InfluEmo content resonance scores, and deterministic portfolio optimization figures as verified system evidence. "
            "2. NEVER invent, alter, or fabricate optimization totals, creator prices, views, reach, impressions, click-through rates, conversions, or financial ROI numbers. "
            "3. Never claim emotion traits guarantee engagement or sponsorship causes engagement changes. "
            "4. Clearly frame your output as strategic guidance explaining the deterministic evidence."
        )

        sponsorship_label = "Sponsored (1)" if payload.sponsored == 1 else "Unsponsored (0)"

        top_emo = ", ".join(
            f"{d['emotion']} ({round(d['share'] * 100)}%)"
            for d in content_intel.get("domain_benchmark", {}).get("dominant_emotions", [])[:3]
        )
        content_block = (
            "VERIFIED INFLUEMO EMOTION & CONTENT RESONANCE EVIDENCE:\n"
            f"- Matched Research Domain: {content_intel.get('matched_influemo_domain')}\n"
            f"- Content Resonance Score: {content_intel.get('resonance_score')} / 100\n"
            f"- Sub-Scores: {json.dumps(content_intel.get('sub_scores', {}))}\n"
            f"- Domain Dominant Emotions: {top_emo or 'N/A'}\n"
            f"- Domain Entropy: {content_intel.get('domain_benchmark', {}).get('normalized_entropy', 'N/A')}\n"
            f"- Explanatory Signals: {'; '.join(content_intel.get('signals', [])) or 'None'}\n\n"
        )

        if portfolio_ev and isinstance(portfolio_ev, dict) and portfolio_ev.get("primary_portfolio"):
            prim = portfolio_ev["primary_portfolio"]
            selected_names = ", ".join(
                f"{c.get('name')} ({c.get('tier')}, ₹{c.get('cost_inr'):,.0f}, ~{c.get('predicted_likes')} likes)"
                for c in prim.get("selected_creators", [])
            )
            portfolio_block = (
                "VERIFIED DETERMINISTIC CREATOR PORTFOLIO OPTIMIZATION EVIDENCE:\n"
                f"- Solver: {portfolio_ev.get('solver', 'Exact 0-1 Branch-and-Bound')} | Model: {portfolio_ev.get('model_version_used', 'v2')}\n"
                f"- Synthetic Demo Pricing?: {bool(portfolio_ev.get('is_synthetic_demo', False))}\n"
                f"- Selected Creators ({prim.get('selected_count', 0)}): {selected_names or 'None'}\n"
                f"- Total Spend (INR): ₹{prim.get('total_spend_inr', 0):,.0f} of ₹{portfolio_ev.get('total_budget_inr', payload.budget_inr):,.0f} ({prim.get('budget_utilization_pct', 0)}% utilized)\n"
                f"- Remaining Unallocated Budget (INR): ₹{prim.get('remaining_budget_inr', 0):,.0f}\n"
                f"- Aggregated Expected Likes / Comments: {prim.get('aggregated_predicted_likes', 0)} likes / {prim.get('aggregated_predicted_comments', 0)} comments\n"
                f"- Trade-Off Notes: {'; '.join(portfolio_ev.get('trade_off_notes', []))}\n\n"
            )
        else:
            portfolio_block = (
                "PORTFOLIO OPTIMIZATION EVIDENCE:\n"
                "- No multi-creator candidate pool was submitted for this run; recommend using the "
                "Portfolio Simulator with exact creator cost quotes before finalizing creator splits.\n\n"
            )

        prompt = (
            "Analyze the following influencer campaign brief alongside the verified ML, Content Intelligence, "
            "and Portfolio evidence, and generate:\n"
            "(A) Structured campaign intelligence across all 7 required fields, and\n"
            "(B) An AI Decision Council with exactly 3 members explaining these 3 distinct perspectives:\n"
            "  1. 'Growth Strategist' — growth & campaign potential grounded in ML predictions & InfluEmo resonance.\n"
            "  2. 'Brand & Risk Auditor' — brand suitability, emotional tone alignment, disclosure & risk considerations.\n"
            "  3. 'Budget & Portfolio Lead' — budget allocation, cost-efficiency & portfolio trade-offs grounded in constraints.\n\n"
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
            "ACTUAL ML MODEL ENGAGEMENT ESTIMATES (single reference post):\n"
            f"- Influencer Followers: {payload.user_followers:,}\n"
            f"- Post Sponsorship Type: {sponsorship_label}\n"
            f"- ML-Predicted Likes: {payload.predicted_likes}\n"
            f"- ML-Predicted Comments: {payload.predicted_comments}\n\n"
            f"{content_block}"
            f"{portfolio_block}"
            "Remember: do NOT claim sponsorship causes engagement changes, do NOT invent optimization "
            "numbers, and do NOT invent views, reach, conversions, or ROI numbers."
        )

        provider_used = "gemini"
        model_used = self.model_name
        fallback_used = False
        fallback_reason: str | None = None

        try:
            result = self.generate_structured_json(
                prompt=prompt,
                response_schema=GeminiAnalysisPayload,
                system_instruction=system_instruction,
            )
        except (GeminiRateLimitError, GeminiTimeoutError, GeminiUnavailableError) as primary_exc:
            if not self.fallback_provider or not self.fallback_provider.is_configured():
                raise

            fallback_reason = type(primary_exc).__name__
            try:
                result = self.fallback_provider.generate_structured_json(
                    prompt=prompt,
                    response_schema=GeminiAnalysisPayload,
                    system_instruction=system_instruction,
                )
            except GroqValidationError as fb_exc:
                raise GeminiValidationError(
                    "Primary Gemini provider failed transiently and fallback Groq returned invalid structured output."
                ) from fb_exc
            except GroqAuthError as fb_exc:
                raise GeminiAuthError(
                    "Primary Gemini provider failed transiently and fallback Groq credentials were rejected."
                ) from fb_exc
            except GroqRateLimitError as fb_exc:
                raise GeminiRateLimitError(
                    "Both primary (Gemini) and fallback (Groq) providers reached rate limits."
                ) from fb_exc
            except GroqTimeoutError as fb_exc:
                raise GeminiTimeoutError(
                    "Both primary (Gemini) and fallback (Groq) providers timed out."
                ) from fb_exc
            except (GroqUnavailableError, GroqServiceError, GroqConfigError) as fb_exc:
                raise GeminiUnavailableError(
                    "Both primary (Gemini) and fallback (Groq) LLM providers are currently unavailable."
                ) from fb_exc

            provider_used = "groq"
            model_used = self.fallback_provider.model_name
            fallback_used = True

        provider_label = (
            "Google Gemini AI" if provider_used == "gemini" else "Groq Fallback AI"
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
            content_intelligence=content_intel,
            portfolio_summary=portfolio_ev,
            model_used=model_used,
            provider_used=provider_used,
            fallback_used=fallback_used,
            fallback_reason=fallback_reason,
            disclaimer=(
                "Engagement counts (likes and comments) are ML-generated estimates from "
                "follower count and sponsorship status. Content resonance uses InfluEmo lexical "
                "profiles; portfolio splits are deterministically computed; strategic guidance "
                f"is generated by {provider_label} ({model_used}) and never estimates views, reach, conversions, or ROI."
            ),
        )


gemini_service = GeminiService()
