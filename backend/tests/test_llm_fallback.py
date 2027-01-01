"""Integration & failure-mode tests for Gemini primary + Groq optional fallback."""

from __future__ import annotations

import os
import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402
from schemas import (  # noqa: E402
    CampaignAnalyzeRequest,
    CampaignIntelligence,
    CouncilMemberOpinion,
    GeminiAnalysisPayload,
)
from services.gemini_service import (  # noqa: E402
    GeminiAuthError,
    GeminiConfigError,
    GeminiRateLimitError,
    GeminiService,
    GeminiTimeoutError,
    GeminiUnavailableError,
    GeminiValidationError,
    gemini_service,
)
from services.groq_service import (  # noqa: E402
    GroqService,
    GroqUnavailableError,
    GroqValidationError,
)


def _sample_request() -> CampaignAnalyzeRequest:
    return CampaignAnalyzeRequest(
        campaign_name="Groq Fallback Validation Brief",
        category="D2C Skincare & Beauty",
        objective="Conversions",
        product_description="Vitamin C serum with dermatologist tested efficacy for daily care.",
        target_audience="Urban skincare shoppers 22-35",
        budget_inr=250000,
        duration="30 Days",
        creator_type="Micro",
        risk_preference="Balanced",
        instructions="Explicit sponsored disclosure required.",
        user_followers=25000,
        sponsored=1,
        predicted_likes=251.01,
        predicted_comments=14.93,
    )


def _mock_payload() -> GeminiAnalysisPayload:
    return GeminiAnalysisPayload(
        analysis=CampaignIntelligence(
            campaign_strategy="Focus on creator demo routines.",
            influencer_suitability="Micro creators match skincare credibility.",
            audience_targeting="Target urban skincare shoppers.",
            budget_allocation_suggestions="Reserve ₹2,50,000 across 3 micro creators.",
            engagement_expectations="Reference ML baseline: 251.01 likes, 14.93 comments.",
            campaign_risks=["Creative fatigue across repetitive scripts."],
            optimization_recommendations=["Test unboxing vs morning routine hooks."],
        ),
        decision_council=[
            CouncilMemberOpinion(
                role="Growth Strategist",
                stance="Approve",
                rationale="Strong alignment with niche beauty buyers.",
                action_item="Prioritize micro skincare reviewers.",
            ),
            CouncilMemberOpinion(
                role="Brand & Risk Auditor",
                stance="Caution",
                rationale="Require clear #ad disclosure.",
                action_item="Verify pre-publish claim compliance.",
            ),
            CouncilMemberOpinion(
                role="Budget & Portfolio Lead",
                stance="Optimize",
                rationale="Preserve 15% contingency within ₹2.5L cap.",
                action_item="Run branch-and-bound split before contracting.",
            ),
        ],
    )


class TestLLMProviderFallback(unittest.TestCase):
    def test_gemini_success_does_not_call_groq(self) -> None:
        mock_groq = MagicMock(spec=GroqService)
        mock_groq.is_configured.return_value = True
        svc = GeminiService(fallback_provider=mock_groq)

        with patch.object(svc, "generate_structured_json", return_value=_mock_payload()) as gen:
            resp = svc.analyze_campaign(_sample_request())

        gen.assert_called_once()
        mock_groq.generate_structured_json.assert_not_called()
        self.assertEqual(resp.provider_used, "gemini")
        self.assertEqual(resp.model_used, "gemini-3.5-flash-lite")
        self.assertFalse(resp.fallback_used)
        self.assertIsNone(resp.fallback_reason)
        self.assertIsNotNone(resp.content_intelligence)

    def test_retryable_gemini_failures_trigger_live_groq_fallback(self) -> None:
        for exc_cls in (
            GeminiRateLimitError,
            GeminiTimeoutError,
            GeminiUnavailableError,
        ):
            with self.subTest(exc_cls=exc_cls.__name__):
                svc = GeminiService(fallback_provider=GroqService())
                with patch.object(
                    svc, "generate_structured_json", side_effect=exc_cls("simulated failure")
                ):
                    resp = svc.analyze_campaign(_sample_request())

                self.assertEqual(resp.provider_used, "groq")
                self.assertEqual(resp.model_used, "openai/gpt-oss-20b")
                self.assertTrue(resp.fallback_used)
                self.assertEqual(resp.fallback_reason, exc_cls.__name__)
                self.assertEqual(len(resp.decision_council), 3)
                self.assertIsNotNone(resp.content_intelligence)
                self.assertIn("Groq Fallback AI", resp.disclaimer)
                self.assertIn("openai/gpt-oss-20b", resp.disclaimer)

    def test_non_retryable_errors_never_trigger_groq_fallback(self) -> None:
        for exc_cls in (GeminiAuthError, GeminiConfigError, GeminiValidationError):
            with self.subTest(exc_cls=exc_cls.__name__):
                mock_groq = MagicMock(spec=GroqService)
                mock_groq.is_configured.return_value = True
                svc = GeminiService(fallback_provider=mock_groq)
                with patch.object(
                    svc, "generate_structured_json", side_effect=exc_cls("non-retryable")
                ):
                    with self.assertRaises(exc_cls):
                        svc.analyze_campaign(_sample_request())
                mock_groq.generate_structured_json.assert_not_called()

    def test_missing_groq_key_preserves_gemini_only_behavior(self) -> None:
        svc = GeminiService(fallback_provider=GroqService())
        with patch.dict(os.environ, {"GROQ_API_KEY": ""}, clear=False), patch(
            "services.groq_service.ENV_PATH", Path("/nonexistent/.env")
        ):
            self.assertFalse(svc.fallback_provider.is_configured())
            with patch.object(
                svc, "generate_structured_json", return_value=_mock_payload()
            ):
                ok_resp = svc.analyze_campaign(_sample_request())
                self.assertEqual(ok_resp.provider_used, "gemini")

            with patch.object(
                svc,
                "generate_structured_json",
                side_effect=GeminiRateLimitError("gemini 429"),
            ):
                with self.assertRaises(GeminiRateLimitError):
                    svc.analyze_campaign(_sample_request())

    def test_invalid_groq_structured_response_maps_to_validation_error(self) -> None:
        groq = GroqService()
        fake_resp = MagicMock()
        fake_resp.status_code = 200
        fake_resp.json.return_value = {
            "choices": [{"message": {"content": '{"bad": "schema"}'}}]
        }

        svc = GeminiService(fallback_provider=groq)
        with patch.object(
            svc, "generate_structured_json", side_effect=GeminiUnavailableError("503")
        ), patch("services.groq_service.requests.post", return_value=fake_resp):
            with self.assertRaises(GeminiValidationError):
                svc.analyze_campaign(_sample_request())

    def test_both_providers_unavailable_returns_http_503_via_api(self) -> None:
        with TestClient(app) as client, patch.object(
            gemini_service,
            "generate_structured_json",
            side_effect=GeminiUnavailableError("503"),
        ), patch.object(
            gemini_service.fallback_provider,
            "generate_structured_json",
            side_effect=GroqUnavailableError("groq 503"),
        ):
            res = client.post(
                "/api/ai/analyze-campaign",
                json=_sample_request().model_dump(),
            )
            self.assertEqual(res.status_code, 503)
            self.assertNotIn("gsk_", res.text)
            self.assertNotIn("AIza", res.text)

    def test_invalid_campaign_input_returns_422_without_calling_providers(self) -> None:
        with TestClient(app) as client, patch.object(
            gemini_service, "generate_structured_json"
        ) as g_call, patch.object(
            gemini_service.fallback_provider, "generate_structured_json"
        ) as q_call:
            res = client.post(
                "/api/ai/analyze-campaign",
                json={
                    "objective": "Awareness",
                    "product_description": "short",
                    "target_audience": "all",
                    "budget_inr": -100,
                    "user_followers": 25000,
                    "sponsored": 1,
                    "predicted_likes": 251.01,
                    "predicted_comments": 14.93,
                },
            )
            self.assertEqual(res.status_code, 422)
            g_call.assert_not_called()
            q_call.assert_not_called()


if __name__ == "__main__":
    unittest.main()
