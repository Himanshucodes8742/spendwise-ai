"""Phase 7 unit tests for Adaptive Campaign Intelligence Engine (Phases 1-4)."""

from __future__ import annotations

import itertools
import json
import sys
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ML_SRC_DIR = PROJECT_ROOT / "ml" / "src"
if str(ML_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SRC_DIR))

BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import emotion_intelligence as ei  # noqa: E402
import portfolio_optimizer as po  # noqa: E402
from services.ml_service import ml_service  # noqa: E402


class TestAdaptiveIntelligenceEngine(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        ml_service.load_models()

    def test_phase1_inventory_report_present(self) -> None:
        p1_path = PROJECT_ROOT / "ml" / "reports" / "phase1_data_intelligence.json"
        self.assertTrue(p1_path.exists())
        data = json.loads(p1_path.read_text(encoding="utf-8"))
        self.assertEqual(data["zenodo"]["processed"]["rows"], 57840)
        self.assertFalse(data["compatibility_findings"]["can_merge_zenodo_and_influemo_directly"])

    def test_phase2_entropy_and_content_resonance(self) -> None:
        h_zero, nh_zero = ei.compute_shannon_entropy({})
        self.assertEqual((h_zero, nh_zero), (0.0, 0.0))

        h_uniform, nh_uniform = ei.compute_shannon_entropy(
            {k: 10 for k in ei.EMOTION_DIMENSIONS}
        )
        self.assertAlmostEqual(h_uniform, 3.0, places=3)
        self.assertAlmostEqual(nh_uniform, 1.0, places=3)

        res = ei.analyze_campaign_content_resonance(
            category="D2C Skincare & Beauty",
            objective="Conversions",
            product_description="Dermatologist tested vitamin C glow serum with honest proof.",
            target_audience="Skincare buyers",
        )
        self.assertEqual(res["matched_influemo_domain"], "Fashion")
        self.assertGreaterEqual(res["resonance_score"], 0.0)
        self.assertLessEqual(res["resonance_score"], 100.0)
        self.assertIn("sub_scores", res)
        self.assertIn("Does not guarantee engagement", res["disclaimer"])

    def test_phase3_v1_preserved_and_v2_evaluation(self) -> None:
        v1 = ml_service.predict(user_followers=25000, sponsored=1, model_version="v1")
        self.assertEqual(v1["predicted_likes"], 251.01)
        self.assertEqual(v1["predicted_comments"], 14.93)

        v2 = ml_service.predict(user_followers=25000, sponsored=1, model_version="v2")
        self.assertGreaterEqual(v2["predicted_likes"], 0.0)
        self.assertGreaterEqual(v2["predicted_comments"], 0.0)

        eval_path = PROJECT_ROOT / "ml" / "reports" / "evaluation_v2_report.json"
        eval_data = json.loads(eval_path.read_text(encoding="utf-8"))
        self.assertTrue(eval_data["v1_preserved"])
        self.assertFalse(eval_data["chronological_validation"]["supported"])
        self.assertFalse(eval_data["influemo_merge_decision"]["merged_with_zenodo"])

    def test_phase4_optimizer_optimality_and_constraints(self) -> None:
        l_mod, c_mod, ver = ml_service.get_pair("v2")
        cands = po.SYNTHETIC_DEMO_CANDIDATES
        res = po.optimize_creator_portfolio(
            total_budget_inr=300000,
            objective="Engagement",
            candidates=cands,
            min_creators=2,
            max_creators=3,
            required_tiers=["Micro"],
            tier_max_counts={"Micro": 2},
            model_version="v2",
            is_synthetic_demo=True,
            likes_model=l_mod,
            comments_model=c_mod,
            resolved_version=ver,
        )
        prim = res["primary_portfolio"]
        self.assertTrue(res["is_synthetic_demo"])
        self.assertLessEqual(prim["total_spend_inr"], 300000.0)
        self.assertGreaterEqual(prim["selected_count"], 2)
        self.assertLessEqual(prim["selected_count"], 3)
        self.assertGreaterEqual(prim["tier_breakdown"].get("Micro", 0), 1)
        self.assertLessEqual(prim["tier_breakdown"].get("Micro", 0), 2)

        # Cross-check exact optimality against exhaustive enumeration
        scored = res["all_scored_candidates"]
        best_bruteforce = 0.0
        for r in range(2, 4):
            for combo in itertools.combinations(scored, r):
                cost = sum(x["cost_inr"] for x in combo)
                tiers = [x["tier"] for x in combo]
                if cost <= 300000.0 and "Micro" in tiers and tiers.count("Micro") <= 2:
                    best_bruteforce = max(
                        best_bruteforce, sum(x["objective_score"] for x in combo)
                    )
        self.assertAlmostEqual(prim["objective_score"], round(best_bruteforce, 2), places=2)

    def test_phase4_infeasible_constraints_raise_value_error(self) -> None:
        l_mod, c_mod, ver = ml_service.get_pair("v2")
        with self.assertRaises(ValueError):
            po.optimize_creator_portfolio(
                total_budget_inr=10000,
                objective="Engagement",
                candidates=po.SYNTHETIC_DEMO_CANDIDATES,
                min_creators=2,
                likes_model=l_mod,
                comments_model=c_mod,
                resolved_version=ver,
            )


if __name__ == "__main__":
    unittest.main()
