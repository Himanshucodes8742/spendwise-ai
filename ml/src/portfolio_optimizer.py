"""Phase 4: Constrained Multi-Creator Portfolio Optimization Engine (Branch-and-Bound)."""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

SRC_DIR = Path(__file__).resolve().parent
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from feature_engineering import FEATURE_COLUMNS, build_features

PROJECT_ROOT = SRC_DIR.parent.parent
V1_MODELS_DIR = PROJECT_ROOT / "ml" / "models"
V2_MODELS_DIR = PROJECT_ROOT / "ml" / "models" / "v2"

MAX_EXACT_CANDIDATES = 24


def infer_creator_tier(followers: int) -> str:
    if followers < 10_000:
        return "Nano"
    if followers < 100_000:
        return "Micro"
    if followers < 500_000:
        return "Mid-tier"
    return "Macro"


def _load_predictor_pair(model_version: str = "v2") -> tuple[Any, Any, str]:
    if model_version == "v2":
        likes_p = V2_MODELS_DIR / "likes_v2_model.joblib"
        comments_p = V2_MODELS_DIR / "comments_v2_model.joblib"
        if likes_p.exists() and comments_p.exists():
            return (
                joblib.load(likes_p),
                joblib.load(comments_p),
                "v2 (hgb_log1p_regularized)",
            )
    likes_v1 = V1_MODELS_DIR / "likes_model.joblib"
    comments_v1 = V1_MODELS_DIR / "comments_model.joblib"
    if not likes_v1.exists() or not comments_v1.exists():
        raise FileNotFoundError("ML engagement models not found.")
    return (
        joblib.load(likes_v1),
        joblib.load(comments_v1),
        "v1 (hist_gradient_boosting)",
    )


def score_creator_candidates(
    candidates: list[dict[str, Any]],
    objective: str,
    model_version: str = "v2",
    likes_model: Any | None = None,
    comments_model: Any | None = None,
    resolved_version: str | None = None,
) -> tuple[list[dict[str, Any]], str]:
    """Run batch ML inference and compute transparent objective scores per candidate."""
    if not candidates:
        raise ValueError("At least one creator candidate is required.")
    if len(candidates) > MAX_EXACT_CANDIDATES:
        raise ValueError(
            f"Exact portfolio optimizer supports up to {MAX_EXACT_CANDIDATES} candidates per run."
        )

    if likes_model is None or comments_model is None:
        likes_model, comments_model, resolved_version = _load_predictor_pair(model_version)
    version_label = resolved_version or model_version

    rows = []
    for idx, c in enumerate(candidates):
        followers = int(c["user_followers"])
        sponsored = int(c.get("sponsored", 1))
        cost_inr = float(c["cost_inr"])
        if followers < 0:
            raise ValueError(f"Candidate {idx + 1} has negative followers.")
        if sponsored not in (0, 1):
            raise ValueError(f"Candidate {idx + 1} sponsored flag must be 0 or 1.")
        if cost_inr <= 0:
            raise ValueError(f"Candidate {idx + 1} cost_inr must be > 0.")
        rows.append({"user_followers": followers, "sponsored": sponsored})

    input_df = pd.DataFrame(rows)
    features = build_features(input_df)[FEATURE_COLUMNS]
    pred_likes = np.clip(likes_model.predict(features), 0.0, None)
    pred_comments = np.clip(comments_model.predict(features), 0.0, None)

    scored: list[dict[str, Any]] = []
    for idx, c in enumerate(candidates):
        followers = int(c["user_followers"])
        sponsored = int(c.get("sponsored", 1))
        cost_inr = round(float(c["cost_inr"]), 2)
        likes = round(float(pred_likes[idx]), 2)
        comments = round(float(pred_comments[idx]), 2)
        tier = str(c.get("tier") or infer_creator_tier(followers))

        # Transparent objective utility using ONLY ML likes & comments (no fabricated reach/ROI)
        if objective == "Engagement":
            utility = likes + 6.0 * comments
        elif objective == "Conversions":
            tier_trust = 1.1 if tier in ("Nano", "Micro") else 1.0
            utility = (likes + 4.0 * comments) * tier_trust
        else:  # Awareness
            utility = likes + 1.5 * comments

        scored.append(
            {
                "index": idx,
                "name": str(c.get("name") or f"Creator {idx + 1}").strip(),
                "user_followers": followers,
                "sponsored": sponsored,
                "tier": tier,
                "cost_inr": cost_inr,
                "predicted_likes": likes,
                "predicted_comments": comments,
                "objective_score": round(float(utility), 2),
                "engagement_per_1k_inr": round(
                    ((likes + comments) / cost_inr) * 1000.0, 3
                ),
            }
        )

    return scored, version_label


@dataclass
class _PortfolioSolution:
    indices: tuple[int, ...]
    total_cost: float
    total_likes: float
    total_comments: float
    total_score: float


def _build_portfolio_summary(
    sol: _PortfolioSolution,
    scored_candidates: list[dict[str, Any]],
    total_budget_inr: float,
    label: str,
    rationale: str,
) -> dict[str, Any]:
    selected = [scored_candidates[i] for i in sol.indices]
    tier_breakdown: dict[str, int] = {}
    for item in selected:
        tier_breakdown[item["tier"]] = tier_breakdown.get(item["tier"], 0) + 1

    remaining = round(total_budget_inr - sol.total_cost, 2)
    utilization = (
        round((sol.total_cost / total_budget_inr) * 100.0, 1)
        if total_budget_inr > 0
        else 0.0
    )
    return {
        "portfolio_name": label,
        "rationale": rationale,
        "selected_count": len(selected),
        "total_spend_inr": round(sol.total_cost, 2),
        "remaining_budget_inr": remaining,
        "budget_utilization_pct": utilization,
        "aggregated_predicted_likes": round(sol.total_likes, 2),
        "aggregated_predicted_comments": round(sol.total_comments, 2),
        "objective_score": round(sol.total_score, 2),
        "engagement_per_1k_inr": round(
            ((sol.total_likes + sol.total_comments) / sol.total_cost) * 1000.0, 3
        )
        if sol.total_cost > 0
        else 0.0,
        "tier_breakdown": tier_breakdown,
        "selected_creators": selected,
    }


def optimize_creator_portfolio(
    total_budget_inr: float,
    objective: str,
    candidates: list[dict[str, Any]],
    min_creators: int = 1,
    max_creators: int | None = None,
    required_tiers: list[str] | None = None,
    tier_max_counts: dict[str, int] | None = None,
    model_version: str = "v2",
    is_synthetic_demo: bool = False,
    likes_model: Any | None = None,
    comments_model: Any | None = None,
    resolved_version: str | None = None,
) -> dict[str, Any]:
    """Solve exact 0-1 constrained creator portfolio optimization via branch-and-bound."""
    if total_budget_inr <= 0:
        raise ValueError("total_budget_inr must be greater than 0.")
    if min_creators < 1:
        raise ValueError("min_creators must be at least 1.")

    n = len(candidates)
    effective_max = min(max_creators if max_creators is not None else n, n)
    if effective_max < min_creators:
        raise ValueError("max_creators cannot be smaller than min_creators.")
    if min_creators > n:
        raise ValueError(
            f"min_creators ({min_creators}) exceeds available candidates ({n})."
        )

    scored, version_label = score_creator_candidates(
        candidates=candidates,
        objective=objective,
        model_version=model_version,
        likes_model=likes_model,
        comments_model=comments_model,
        resolved_version=resolved_version,
    )

    required_tier_set = set(required_tiers or [])
    tier_caps = dict(tier_max_counts or {})

    # Sort descending by objective_score / cost_inr for faster branch-and-bound pruning
    order = sorted(
        range(n),
        key=lambda i: (scored[i]["objective_score"] / scored[i]["cost_inr"], scored[i]["objective_score"]),
        reverse=True,
    )
    ordered = [scored[i] for i in order]

    # Suffix upper bound on remaining objective score
    suffix_score = [0.0] * (n + 1)
    suffix_min_cost = [0.0] * (n + 1)
    for i in range(n - 1, -1, -1):
        suffix_score[i] = suffix_score[i + 1] + ordered[i]["objective_score"]

    best_score = -1.0
    feasible_solutions: list[_PortfolioSolution] = []

    current_indices: list[int] = []
    tier_counts: dict[str, int] = {}

    def backtrack(pos: int, cost: float, likes: float, comments: float, score: float) -> None:
        nonlocal best_score

        count = len(current_indices)
        if count >= min_creators:
            if required_tier_set.issubset(
                {t for t, cnt in tier_counts.items() if cnt > 0}
            ):
                sol = _PortfolioSolution(
                    indices=tuple(ordered[i]["index"] for i in current_indices),
                    total_cost=cost,
                    total_likes=likes,
                    total_comments=comments,
                    total_score=score,
                )
                feasible_solutions.append(sol)
                if score > best_score:
                    best_score = score

        if pos == n or count == effective_max:
            return
        if count + (n - pos) < min_creators:
            return
        # Prune only when we already have >120 solutions and this branch cannot beat best
        if len(feasible_solutions) > 120 and score + suffix_score[pos] <= best_score:
            return

        cand = ordered[pos]
        tier = cand["tier"]
        cap = tier_caps.get(tier)
        can_take = (
            cost + cand["cost_inr"] <= total_budget_inr + 1e-6
            and (cap is None or tier_counts.get(tier, 0) < cap)
        )

        if can_take:
            current_indices.append(pos)
            tier_counts[tier] = tier_counts.get(tier, 0) + 1
            backtrack(
                pos + 1,
                cost + cand["cost_inr"],
                likes + cand["predicted_likes"],
                comments + cand["predicted_comments"],
                score + cand["objective_score"],
            )
            tier_counts[tier] -= 1
            current_indices.pop()

        backtrack(pos + 1, cost, likes, comments, score)

    backtrack(0, 0.0, 0.0, 0.0, 0.0)

    if not feasible_solutions:
        cheapest_sum = sum(sorted(c["cost_inr"] for c in scored)[:min_creators])
        raise ValueError(
            f"No feasible portfolio satisfies all constraints. Minimum cost for {min_creators} "
            f"creator(s) is ₹{cheapest_sum:,.0f} vs budget ₹{total_budget_inr:,.0f}"
            + (
                f", or required tiers {sorted(required_tier_set)} could not be satisfied."
                if required_tier_set
                else "."
            )
        )

    # 1. Primary optimal portfolio (highest objective score, lower cost tiebreak)
    feasible_solutions.sort(key=lambda s: (-s.total_score, s.total_cost))
    primary_sol = feasible_solutions[0]

    alternatives: list[dict[str, Any]] = []
    seen_sets = {frozenset(primary_sol.indices)}

    # 2. Cost-efficient alternative (highest engagement per 1k INR among distinct sets)
    efficiency_sorted = sorted(
        feasible_solutions,
        key=lambda s: (
            -((s.total_likes + s.total_comments) / max(s.total_cost, 1.0)),
            s.total_cost,
        ),
    )
    for sol in efficiency_sorted:
        if frozenset(sol.indices) not in seen_sets:
            seen_sets.add(frozenset(sol.indices))
            alternatives.append(
                _build_portfolio_summary(
                    sol,
                    scored,
                    total_budget_inr,
                    "Cost-Efficient Alternative",
                    (
                        f"Maximizes predicted engagement per ₹1,000 spent while spending "
                        f"₹{sol.total_cost:,.0f} (leaving ₹{total_budget_inr - sol.total_cost:,.0f} unallocated)."
                    ),
                )
            )
            break

    # 3. Broad-Creator / Diversified alternative (more creators or distinct tier spread)
    diverse_sorted = sorted(
        feasible_solutions,
        key=lambda s: (
            -len({scored[i]["tier"] for i in s.indices}),
            -len(s.indices),
            -s.total_score,
        ),
    )
    for sol in diverse_sorted:
        if frozenset(sol.indices) not in seen_sets:
            seen_sets.add(frozenset(sol.indices))
            alternatives.append(
                _build_portfolio_summary(
                    sol,
                    scored,
                    total_budget_inr,
                    "Diversified Creators Alternative",
                    (
                        f"Spreads risk across {len(sol.indices)} creators and "
                        f"{len({scored[i]['tier'] for i in sol.indices})} tier(s) within budget."
                    ),
                )
            )
            break

    primary = _build_portfolio_summary(
        primary_sol,
        scored,
        total_budget_inr,
        "Optimal Portfolio",
        (
            f"Maximizes {objective}-weighted ML engagement score ({primary_sol.total_score:,.1f}) "
            f"within ₹{total_budget_inr:,.0f} budget and creator count bounds [{min_creators}, {effective_max}]."
        ),
    )

    trade_off_notes = [
        (
            f"Selected {primary['selected_count']} of {n} candidates utilizing "
            f"{primary['budget_utilization_pct']}% of the ₹{total_budget_inr:,.0f} budget."
        ),
        (
            "Optimization scores are computed deterministically via branch-and-bound using "
            "ML-predicted likes and comments and user-supplied creator costs."
        ),
    ]
    if alternatives:
        alt0 = alternatives[0]
        spend_diff = primary["total_spend_inr"] - alt0["total_spend_inr"]
        if spend_diff > 0:
            trade_off_notes.append(
                f"'{alt0['portfolio_name']}' saves ₹{spend_diff:,.0f} compared to the primary optimal "
                f"portfolio with {alt0['engagement_per_1k_inr']} engagements per ₹1,000."
            )

    return {
        "status": "optimal",
        "solver": "Exact 0-1 Branch-and-Bound",
        "model_version_used": version_label,
        "objective": objective,
        "total_budget_inr": round(float(total_budget_inr), 2),
        "constraints": {
            "min_creators": min_creators,
            "max_creators": effective_max,
            "required_tiers": sorted(required_tier_set),
            "tier_max_counts": tier_caps,
            "candidate_pool_size": n,
            "feasible_portfolios_evaluated": len(feasible_solutions),
        },
        "is_synthetic_demo": bool(is_synthetic_demo),
        "pricing_note": (
            "Synthetic demonstration creator fees used (not real influencer quotes)."
            if is_synthetic_demo
            else "Uses user-supplied creator cost inputs (SpendWise never invents influencer prices)."
        ),
        "primary_portfolio": primary,
        "alternative_portfolios": alternatives,
        "all_scored_candidates": scored,
        "trade_off_notes": trade_off_notes,
        "disclaimer": (
            "Aggregated predictions cover expected post likes and comments only (single-post ML "
            "estimates). They do not estimate views, reach, conversions, or financial ROI."
        ),
    }


SYNTHETIC_DEMO_CANDIDATES = [
    {"name": "Demo Nano Creator A", "user_followers": 6500, "cost_inr": 15000, "sponsored": 1},
    {"name": "Demo Micro Creator B", "user_followers": 25000, "cost_inr": 45000, "sponsored": 1},
    {"name": "Demo Micro Creator C", "user_followers": 62000, "cost_inr": 85000, "sponsored": 1},
    {"name": "Demo Mid-Tier Creator D", "user_followers": 180000, "cost_inr": 190000, "sponsored": 1},
    {"name": "Demo Macro Creator E", "user_followers": 550000, "cost_inr": 380000, "sponsored": 1},
]
