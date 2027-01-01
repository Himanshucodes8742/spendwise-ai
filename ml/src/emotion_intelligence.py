"""Phase 2: Lightweight, explainable Emotion & Content Intelligence pipeline."""

from __future__ import annotations

import json
import math
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

import pandas as pd

SRC_DIR = Path(__file__).resolve().parent
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

from emotion_lexicon import (
    EMOTION_DIMENSIONS,
    NEGATIVE_WORDS,
    POSITIVE_WORDS,
    TOKEN_TO_EMOTIONS,
)

PROJECT_ROOT = SRC_DIR.parent.parent
INFLUEMO_DIR = PROJECT_ROOT / "ml" / "data" / "raw" / "influemo"
REPORTS_DIR = PROJECT_ROOT / "ml" / "reports"
PROFILES_PATH = REPORTS_DIR / "influemo_emotion_profiles.json"

INFLUEMO_FILES = {
    "AI": INFLUEMO_DIR / "AI_Tokens.txt",
    "Climate": INFLUEMO_DIR / "Climate_Tokens.csv",
    "Fashion": INFLUEMO_DIR / "Fashion_Tokens.csv",
    "Journalist": INFLUEMO_DIR / "Journalist_Tokens.csv",
}

TOKEN_REGEX = re.compile(r"[a-zA-Z0-9']+")

OBJECTIVE_EMOTION_PRIORITIES: dict[str, dict[str, float]] = {
    "Awareness": {
        "surprise": 0.25,
        "anticipation": 0.25,
        "joy": 0.25,
        "trust": 0.15,
        "fear": 0.05,
        "sadness": 0.02,
        "disgust": 0.01,
        "anger": 0.02,
    },
    "Engagement": {
        "joy": 0.22,
        "surprise": 0.22,
        "anticipation": 0.20,
        "trust": 0.20,
        "fear": 0.06,
        "anger": 0.05,
        "sadness": 0.03,
        "disgust": 0.02,
    },
    "Conversions": {
        "trust": 0.35,
        "anticipation": 0.28,
        "joy": 0.25,
        "surprise": 0.10,
        "fear": 0.02,
        "sadness": 0.00,
        "disgust": 0.00,
        "anger": 0.00,
    },
}

CATEGORY_TO_INFLUEMO_DOMAIN: dict[str, str] = {
    "d2c skincare & beauty": "Fashion",
    "fashion & apparel": "Fashion",
    "consumer tech & audio": "AI",
    "saas & productivity": "AI",
    "edtech & learning": "AI",
    "health & nutrition": "Climate",
    "food & beverage": "Climate",
    "fintech & payments": "Journalist",
    "media & publishing": "Journalist",
}


def compute_shannon_entropy(emotion_counts: dict[str, int]) -> tuple[float, float]:
    """Compute Shannon entropy (bits) and normalized entropy [0, 1] over 8 emotions."""
    total = sum(emotion_counts.values())
    if total <= 0:
        return 0.0, 0.0
    entropy = 0.0
    for dim in EMOTION_DIMENSIONS:
        count = emotion_counts.get(dim, 0)
        if count > 0:
            p = count / total
            entropy -= p * math.log2(p)
    max_entropy = math.log2(len(EMOTION_DIMENSIONS))
    normalized = entropy / max_entropy if max_entropy > 0 else 0.0
    return round(entropy, 4), round(normalized, 4)


def _score_word_counts(word_counts: Counter[str], total_tokens: int) -> dict[str, Any]:
    emotion_counts: dict[str, int] = {dim: 0 for dim in EMOTION_DIMENSIONS}
    emotion_matched_tokens = 0
    matched_word_freq: Counter[str] = Counter()

    pos_count = 0
    neg_count = 0

    for raw_word, freq in word_counts.items():
        w = raw_word.strip().lower().strip(".,!?\"'()[]{}:;#@")
        if not w:
            continue

        matched_emos = TOKEN_TO_EMOTIONS.get(w)
        if matched_emos:
            emotion_matched_tokens += freq
            matched_word_freq[w] += freq
            for emo in matched_emos:
                emotion_counts[emo] += freq

        in_pos = w in POSITIVE_WORDS
        in_neg = w in NEGATIVE_WORDS
        if in_pos and not in_neg:
            pos_count += freq
        elif in_neg and not in_pos:
            neg_count += freq

    total_emo_hits = sum(emotion_counts.values())
    emotion_distribution = {
        dim: round(emotion_counts[dim] / total_emo_hits, 4) if total_emo_hits > 0 else 0.0
        for dim in EMOTION_DIMENSIONS
    }

    neutral_count = max(0, total_tokens - pos_count - neg_count)
    sentiment = {
        "positive": round(pos_count / total_tokens, 4) if total_tokens > 0 else 0.0,
        "negative": round(neg_count / total_tokens, 4) if total_tokens > 0 else 0.0,
        "neutral": round(neutral_count / total_tokens, 4) if total_tokens > 0 else 1.0,
        "counts": {
            "positive": int(pos_count),
            "negative": int(neg_count),
            "neutral": int(neutral_count),
        },
    }

    entropy_bits, normalized_entropy = compute_shannon_entropy(emotion_counts)
    sorted_emos = sorted(
        emotion_distribution.items(), key=lambda item: item[1], reverse=True
    )
    dominant_emotions = [
        {"emotion": emo, "share": share} for emo, share in sorted_emos[:3] if share > 0
    ]

    return {
        "total_tokens": int(total_tokens),
        "emotion_bearing_tokens": int(emotion_matched_tokens),
        "emotion_coverage": round(emotion_matched_tokens / total_tokens, 4)
        if total_tokens > 0
        else 0.0,
        "emotion_counts": emotion_counts,
        "emotion_distribution": emotion_distribution,
        "sentiment": sentiment,
        "emotional_entropy_bits": entropy_bits,
        "normalized_entropy": normalized_entropy,
        "dominant_emotions": dominant_emotions,
        "top_emotion_tokens": [
            {"token": tok, "count": int(cnt)}
            for tok, cnt in matched_word_freq.most_common(12)
        ],
    }


def analyze_influemo_category(category: str, path: Path) -> dict[str, Any]:
    """Stream-process an InfluEmo token file with bounded memory (<50 MiB)."""
    word_counts: Counter[str] = Counter()
    total_tokens = 0
    missing_words = 0

    for chunk in pd.read_csv(
        path,
        usecols=["word"],
        dtype={"word": "string"},
        chunksize=200_000,
    ):
        missing_words += int(chunk["word"].isna().sum())
        clean = chunk["word"].dropna().str.lower().str.strip()
        total_tokens += int(len(clean))
        vc = clean.value_counts()
        for word, count in vc.items():
            word_counts[str(word)] += int(count)

    scored = _score_word_counts(word_counts, total_tokens)
    scored["category"] = category
    scored["source_file"] = str(path.relative_to(PROJECT_ROOT))
    scored["dropped_missing_tokens"] = missing_words
    return scored


def build_and_save_influemo_profiles() -> dict[str, Any]:
    """Compute emotion, sentiment, and entropy profiles across all 4 InfluEmo categories."""
    categories: dict[str, Any] = {}
    overall_counts: dict[str, int] = {dim: 0 for dim in EMOTION_DIMENSIONS}
    overall_tokens = 0
    overall_emo_tokens = 0
    overall_pos = 0
    overall_neg = 0
    overall_neu = 0

    for cat, path in INFLUEMO_FILES.items():
        if not path.exists():
            raise FileNotFoundError(f"InfluEmo file missing: {path}")
        profile = analyze_influemo_category(cat, path)
        categories[cat] = profile
        overall_tokens += profile["total_tokens"]
        overall_emo_tokens += profile["emotion_bearing_tokens"]
        for dim in EMOTION_DIMENSIONS:
            overall_counts[dim] += profile["emotion_counts"][dim]
        overall_pos += profile["sentiment"]["counts"]["positive"]
        overall_neg += profile["sentiment"]["counts"]["negative"]
        overall_neu += profile["sentiment"]["counts"]["neutral"]

    total_hits = sum(overall_counts.values())
    overall_entropy, overall_norm_entropy = compute_shannon_entropy(overall_counts)

    report = {
        "methodology": (
            "Deterministic Plutchik 8-emotion & polarity lexicon scoring across InfluEmo "
            "word tokens using bounded chunked streaming (no external transformers, no "
            "post-level assumptions)."
        ),
        "limitations": [
            "InfluEmo provides isolated sequential tokens without creator IDs, timestamps, or sponsorship flags.",
            "Emotion and sentiment profiles describe domain vocabulary tone only and do not imply causal engagement or conversion lifts.",
        ],
        "overall": {
            "total_tokens": overall_tokens,
            "emotion_bearing_tokens": overall_emo_tokens,
            "emotion_coverage": round(overall_emo_tokens / overall_tokens, 4)
            if overall_tokens > 0
            else 0.0,
            "emotion_distribution": {
                dim: round(overall_counts[dim] / total_hits, 4) if total_hits > 0 else 0.0
                for dim in EMOTION_DIMENSIONS
            },
            "sentiment": {
                "positive": round(overall_pos / overall_tokens, 4) if overall_tokens else 0.0,
                "negative": round(overall_neg / overall_tokens, 4) if overall_tokens else 0.0,
                "neutral": round(overall_neu / overall_tokens, 4) if overall_tokens else 1.0,
            },
            "emotional_entropy_bits": overall_entropy,
            "normalized_entropy": overall_norm_entropy,
        },
        "categories": categories,
    }

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    PROFILES_PATH.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


def load_influemo_profiles() -> dict[str, Any]:
    if PROFILES_PATH.exists():
        return json.loads(PROFILES_PATH.read_text(encoding="utf-8"))
    return build_and_save_influemo_profiles()


def analyze_text_emotions(text: str) -> dict[str, Any]:
    """Score any campaign brief or draft caption across 8 emotions, sentiment, and entropy."""
    tokens = [t.lower() for t in TOKEN_REGEX.findall(text or "")]
    word_counts = Counter(tokens)
    return _score_word_counts(word_counts, len(tokens))


def _cosine_similarity(vec_a: dict[str, float], vec_b: dict[str, float]) -> float:
    dot = sum(vec_a.get(k, 0.0) * vec_b.get(k, 0.0) for k in EMOTION_DIMENSIONS)
    norm_a = math.sqrt(sum(vec_a.get(k, 0.0) ** 2 for k in EMOTION_DIMENSIONS))
    norm_b = math.sqrt(sum(vec_b.get(k, 0.0) ** 2 for k in EMOTION_DIMENSIONS))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return round(dot / (norm_a * norm_b), 4)


def map_category_to_influemo_domain(category: str, text: str = "") -> str:
    """Map a SpendWise product category to the closest InfluEmo research domain."""
    key = (category or "").strip().lower()
    if key in CATEGORY_TO_INFLUEMO_DOMAIN:
        return CATEGORY_TO_INFLUEMO_DOMAIN[key]

    combined = f"{key} {text.lower()}"
    if any(w in combined for w in ("ai", "tech", "software", "app", "gadget", "audio", "saas")):
        return "AI"
    if any(w in combined for w in ("climate", "eco", "sustain", "health", "nutrition", "organic", "plant")):
        return "Climate"
    if any(w in combined for w in ("news", "media", "finance", "fintech", "journal", "policy")):
        return "Journalist"
    return "Fashion"


def analyze_campaign_content_resonance(
    category: str,
    objective: str,
    product_description: str,
    target_audience: str = "",
    instructions: str = "",
) -> dict[str, Any]:
    """Compare campaign text characteristics against InfluEmo category profile and objective."""
    profiles = load_influemo_profiles()
    domain = map_category_to_influemo_domain(
        category, f"{product_description} {target_audience}"
    )
    domain_profile = profiles["categories"][domain]

    combined_text = " ".join(
        part for part in (product_description, target_audience, instructions) if part
    )
    brief_profile = analyze_text_emotions(combined_text)

    obj_key = objective if objective in OBJECTIVE_EMOTION_PRIORITIES else "Awareness"
    obj_target_vec = OBJECTIVE_EMOTION_PRIORITIES[obj_key]

    domain_similarity = _cosine_similarity(
        brief_profile["emotion_distribution"], domain_profile["emotion_distribution"]
    )
    objective_similarity = _cosine_similarity(
        brief_profile["emotion_distribution"], obj_target_vec
    )

    # Penalty if negative sentiment outweighs positive for Conversion-focused campaigns
    pos = brief_profile["sentiment"]["positive"]
    neg = brief_profile["sentiment"]["negative"]
    sentiment_balance = max(0.0, min(1.0, 0.5 + (pos - neg) * 1.5))

    has_brief_emotions = brief_profile["emotion_bearing_tokens"] > 0
    if has_brief_emotions:
        resonance_score = round(
            (0.45 * objective_similarity + 0.35 * domain_similarity + 0.20 * sentiment_balance)
            * 100,
            1,
        )
    else:
        # Neutral descriptive brief with zero matched lexicon words: score based on sentiment neutrality
        resonance_score = round((0.40 * sentiment_balance + 0.25) * 100, 1)

    signals = []
    if not has_brief_emotions:
        signals.append(
            "The campaign brief uses mostly neutral descriptive terms; adding clear benefit or trust cues can sharpen creator framing."
        )
    else:
        top_brief_emo = (
            brief_profile["dominant_emotions"][0]["emotion"]
            if brief_profile["dominant_emotions"]
            else "neutral"
        )
        top_domain_emo = (
            domain_profile["dominant_emotions"][0]["emotion"]
            if domain_profile["dominant_emotions"]
            else "neutral"
        )
        signals.append(
            f"Brief emotional lead is '{top_brief_emo}', compared with InfluEmo '{domain}' domain lead '{top_domain_emo}'."
        )
        if neg > pos:
            signals.append(
                "Brief contains higher negative-polarity terms than positive terms; verify problem-agitation framing fits brand safety."
            )
        if obj_key == "Conversions" and brief_profile["emotion_distribution"]["trust"] < 0.2:
            signals.append(
                "Conversions objective typically benefits from explicit trust/proof cues (e.g., tested, verified, honest review)."
            )
        if obj_key == "Awareness" and brief_profile["normalized_entropy"] < 0.35:
            signals.append(
                "Emotional tone is narrowly concentrated; adding curiosity or anticipation cues can broaden top-of-funnel appeal."
            )

    return {
        "matched_influemo_domain": domain,
        "campaign_objective": obj_key,
        "resonance_score": resonance_score,
        "sub_scores": {
            "objective_alignment": round(objective_similarity * 100, 1),
            "domain_tone_similarity": round(domain_similarity * 100, 1),
            "sentiment_balance": round(sentiment_balance * 100, 1),
        },
        "brief_emotion_profile": brief_profile,
        "domain_benchmark": {
            "category": domain,
            "total_tokens_analyzed": domain_profile["total_tokens"],
            "emotion_distribution": domain_profile["emotion_distribution"],
            "sentiment": domain_profile["sentiment"],
            "emotional_entropy_bits": domain_profile["emotional_entropy_bits"],
            "normalized_entropy": domain_profile["normalized_entropy"],
            "dominant_emotions": domain_profile["dominant_emotions"],
            "top_emotion_tokens": domain_profile["top_emotion_tokens"][:8],
        },
        "signals": signals,
        "disclaimer": (
            "Descriptive content-resonance benchmark derived from InfluEmo token distributions "
            "and Plutchik lexicon scoring. Does not guarantee engagement, reach, or conversions."
        ),
    }


def main() -> None:
    report = build_and_save_influemo_profiles()
    print("=== PHASE 2: INFLUEMO EMOTION PROFILES GENERATED ===")
    print("Total tokens scored:", report["overall"]["total_tokens"])
    print("Overall normalized entropy:", report["overall"]["normalized_entropy"])
    for cat, info in report["categories"].items():
        dom = ", ".join(f"{d['emotion']}({d['share']:.2f})" for d in info["dominant_emotions"])
        print(
            f"  - {cat:10s} | tokens={info['total_tokens']:7d} | coverage={info['emotion_coverage']:.3f} "
            f"| pos={info['sentiment']['positive']:.3f} neg={info['sentiment']['negative']:.3f} "
            f"| H={info['emotional_entropy_bits']:.3f} (norm={info['normalized_entropy']:.3f}) | top={dom}"
        )


if __name__ == "__main__":
    main()
