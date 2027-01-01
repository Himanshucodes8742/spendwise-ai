# SpendWise AI — Adaptive Campaign Intelligence Engine
Competition Technical Dossier & Architecture Report

## 1. Signature Innovation: Adaptive Campaign Intelligence Engine

SpendWise AI converts influencer budget planning from guesswork into an **evidence-backed, verifiable decision pipeline** built strictly on non-fabricated datasets and deterministic mathematical constraints:

1. **Quantitative Engagement Engine (Zenodo V1 + V2)**: Creator-grouped post engagement estimators predicting single-post **likes** and **comments** from follower count and sponsorship status.
2. **Emotion & Content Resonance Engine (InfluEmo)**: Lightweight Plutchik 8-emotion, sentiment polarity, and Shannon entropy analyzer streamed over **1,859,046** InfluEmo sequential word tokens across four research domains (`AI`, `Climate`, `Fashion`, `Journalist`).
3. **Constrained Creator Portfolio Optimizer**: Exact **0-1 Branch-and-Bound** mathematical solver optimizing multi-creator selections under user-supplied fees, total INR budget caps, min/max creator counts, and optional tier constraints (`<= 24` candidates per exact run).
4. **Grounded Gemini Decision Council (`gemini-3.5-flash-lite`)**: Three specialized council perspectives (**Growth Strategist**, **Brand & Risk Auditor**, **Budget & Portfolio Lead**) synthesize verified ML predictions, InfluEmo resonance signals, and exact Branch-and-Bound allocations without altering deterministic figures.

---

## 2. Complete System Architecture

```mermaid
flowchart LR
    U["User / Strategist (React + Vite + Tailwind)"] --> FE_B["Campaign Builder / Content Lab / Portfolio Simulator"]
    FE_B -->|"REST JSON"| API["FastAPI Backend (:8000)"]

    subgraph Engines["Adaptive Intelligence Engines (CPU Bounded)"]
        MLV1["ML Model V1 (Preserved HGB)"]
        MLV2["ML Model V2 (Regularized log1p HGB)"]
        EMO["InfluEmo Content & Emotion Analyzer"]
        OPT["Exact 0-1 Branch-and-Bound Optimizer"]
    end

    API --> MLV1
    API --> MLV2
    API --> EMO
    API --> OPT

    OPT --> MLV2
    API -->|"Verified Evidence Context"| GEM["Google Gemini 3.5 Flash-Lite Decision Council"]
    API <-->|"SQLAlchemy 2 + psycopg3 (JSONB Persistence)"| NEON[("Neon PostgreSQL")]
```

---

## 3. Dataset Inventory & Compatibility Architecture

Full column-by-column specification: [DATA_DICTIONARY.md](file:///Users/himanshu/Desktop/spendwise-ai/ml/reports/DATA_DICTIONARY.md) and machine-readable audit [phase1_data_intelligence.json](file:///Users/himanshu/Desktop/spendwise-ai/ml/reports/phase1_data_intelligence.json).

| Corpus | Format / Granularity | Rows / Tokens | Creators / Targets | Timestamps | Sponsorship Label |
| --- | --- | --- | --- | --- | --- |
| **Zenodo Raw Sponsored** (`sponsored_posts.csv`) | Post-level records | 29,425 rows (96 null followers) | 16,626 creators · `likes`, `comments` | Not available | `sponsored = 1` |
| **Zenodo Raw Unsponsored** (`unsponsored_posts.csv`) | Post-level records | 28,779 rows (268 null followers) | 23,573 creators · `likes`, `comments` | Not available | `sponsored = 0` |
| **Zenodo Processed** (`creator_posts.csv`) | Deduplicated post-level | **57,840 rows** | **39,880** creators · `likes`, `comments` | Not available | Balanced `1` / `0` |
| **InfluEmo** (`AI`, `Climate`, `Fashion`, `Journalist`) | Sequential word tokens (`WordIndex`, `likesCount`, `word`) | **1,859,046 tokens** (`305,570` with `likesCount = -1`; 1 null word) | **No** `user_id`, `user_followers`, `comments`, or post IDs | Not available | Not available |

**Architectural Decision:** Because InfluEmo supplies ungrouped word-token rows with no creator IDs, follower counts, sponsorship flags, or post IDs, Zenodo and InfluEmo **are never force-merged**. Instead, Zenodo powers engagement prediction while InfluEmo powers the independent Phase 2 Content & Emotion Intelligence engine.

---

## 4. ML Model V2 Evaluation (Zenodo Creator-Grouped Validation)

Source: [evaluation_v2_report.json](file:///Users/himanshu/Desktop/spendwise-ai/ml/reports/evaluation_v2_report.json)  
**Split Strategy:** `GroupShuffleSplit` (80/20 holdout: 11,419 test posts) + 5-fold `GroupKFold` grouped strictly by `user_id` to prevent creator leakage. Chronological validation is marked unsupported due to missing timestamps.

| Target | Candidate Model | Test MAE | Test RMSE | Test RMSLE | Test R² | 5-Fold GroupCV RMSLE |
| --- | --- | --- | --- | --- | --- | --- |
| **Likes** | `median_baseline` | 386.3191 | 13,696.4488 | 1.9454 | -0.0007 | 1.9081 ± 0.0305 |
| **Likes** | **V1 Preserved (`likes_model.joblib`)** | 353.7483 | 13,580.5666 | 1.4731 | 0.0161 | — |
| **Likes** | **V2 Selected (`hgb_log1p_regularized`)** | 353.8662 | 13,579.9500 | **1.4721** | **0.0162** | **1.2725 ± 0.0277** |
| **Comments** | `median_baseline` | 20.1561 | 366.9029 | 1.5125 | -0.0028 | — |
| **Comments** | **V1 Preserved (`comments_model.joblib`)** | 19.4585 | 365.0629 | 1.1968 | 0.0073 | — |
| **Comments** | **V2 Selected (`hgb_log1p_regularized`)** | **19.4443** | 365.0646 | **1.1942** | **0.0073** | **1.1290 ± 0.0156** |

```mermaid
xychart-beta
    title "Holdout RMSLE Comparison (Lower Is Better)"
    x-axis ["Likes Baseline", "Likes V1", "Likes V2", "Comments Baseline", "Comments V1", "Comments V2"]
    y-axis "RMSLE" 0 --> 2.2
    bar [1.9454, 1.4731, 1.4721, 1.5125, 1.1968, 1.1942]
```

**Segment Notes (V2 `hgb_log1p_regularized` Likes):**
- Likes sponsored MAE `643.45` / RMSLE `1.5933` vs unsponsored MAE `61.07` / RMSLE `1.3384`.
- Macro accounts (`500K+`, 92 holdout posts) show heavy tail variance (MAE `24,827.48`), confirming why log-target regularization improves rank ordering across typical Nano/Micro creators (10,906 of 11,419 holdout posts).

---

## 5. InfluEmo Emotion & Entropy Profiles

Source: [influemo_emotion_profiles.json](file:///Users/himanshu/Desktop/spendwise-ai/ml/reports/influemo_emotion_profiles.json) (scored across `1,859,045` non-null tokens).

| Domain | Tokens | Top 3 Emotions (Share of Emotion Tokens) | Pos / Neg / Neu Sentiment | Entropy (Bits / Normalized) |
| --- | --- | --- | --- | --- |
| **AI** | 864,749 | `anticipation` (41.25%), `trust` (21.94%), `joy` (18.23%) | +2.18% / -0.69% / 97.14% | `2.3003` (`0.7668`) |
| **Climate** | 379,972 | `joy` (27.51%), `anticipation` (26.17%), `trust` (20.72%) | +2.96% / -1.24% / 95.80% | `2.5784` (`0.8595`) |
| **Fashion** | 486,231 | `joy` (43.31%), `anticipation` (31.17%), `trust` (11.18%) | +3.55% / -0.64% / 95.81% | `2.0805` (`0.6935`) |
| **Journalist** | 128,093 | `joy` (36.38%), `anticipation` (27.81%), `trust` (11.35%) | +2.71% / -1.14% / 96.15% | `2.4287` (`0.8096`) |

```mermaid
xychart-beta
    title "Normalized Emotional Entropy by InfluEmo Domain (0-1)"
    x-axis ["AI", "Climate", "Fashion", "Journalist"]
    y-axis "Normalized Entropy" 0 --> 1
    bar [0.7668, 0.8595, 0.6935, 0.8096]
```

**Verified Example (`POST /api/content/analyze`):** A vitamin C skincare Conversions brief matched **`Fashion`** with **Resonance Score `70.5 / 100`** (Objective Fit `81.2%`, Domain Similarity `53.3%`, Sentiment Balance `76.5%`).

---

## 6. Deterministic Portfolio Optimization Example (Synthetic Demo Pool)

For budget **₹3,00,000**, objective **Engagement**, `min_creators = 2`, `max_creators = 4`, V2 ML engine, evaluated deterministically over 5 **clearly labeled synthetic demo candidates** (`Exact 0-1 Branch-and-Bound`):

- **Primary Optimal Portfolio (`3` creators):**
  - Selected: `Demo Nano Creator A` (6,500 followers · ₹15,000), `Demo Micro Creator C` (62,000 followers · ₹85,000), `Demo Mid-Tier Creator D` (1,80,000 followers · ₹1,90,000).
  - Total Spend: **₹2,90,000** (96.7% budget utilized; ₹10,000 remaining).
  - Aggregated ML Estimates (single-post): **2,496.44 likes**, **54.03 comments**.
- **Alternative 1 — Cost-Efficient Alternative:** Spends **₹2,05,000** (saves ₹85,000 while maximizing engagement per ₹1,000 spent).
- **Infeasible Budget Test (`₹10,000`, `min_creators = 2`):** Cleanly rejected with HTTP `422` citing minimum feasible cost `₹60,000`.

---

## 7. Resource Usage & Model Limitations

- **ML V2 Training Peak RSS:** **258.84 MiB** (single-threaded `n_jobs=1`, 61.6s total runtime — well under 768 MiB target).
- **InfluEmo Corpus Streaming Peak RSS:** **134.53 MiB**.
- **Live FastAPI Backend Process RSS:** **275.30 MiB** (measured via `ps` with V1 + V2 models, InfluEmo profiles, and optimizer loaded).
- **Responsible-Use Boundaries:**
  - Models predict post-level **likes** and **comments** solely from `user_followers` and `sponsored` status. They **do not** predict views, reach, impressions, clicks, conversions, or ROI.
  - High statistical variance in viral creator tails yields modest raw `R²` (`0.0162` likes, `0.0073` comments) despite strong rank-order error reduction (`RMSLE`).
  - Content resonance measures lexical emotion alignment only and never guarantees engagement or sales.
  - Creator fees are strictly user-supplied (never scraped or invented); bundled preset rows are explicitly flagged as `Synthetic Demo Pricing`.
