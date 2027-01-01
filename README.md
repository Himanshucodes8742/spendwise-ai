# SpendWise AI

### *"From Campaign Intent to Evidence-Backed Creator Allocation."*

**SpendWise AI** is an AI-native influencer campaign planning, content resonance, and budget optimization platform built for the **EnCode 2027** challenge by **UDGAM at IIT Guwahati** in association with **Live2.ai**, addressing the official problem statement:

> **"Spend It Right — Designing an AI-native way to plan creator campaigns."**

Official Repository: [https://github.com/Himanshucodes8742/spendwise-ai](https://github.com/Himanshucodes8742/spendwise-ai)

[![React 19](https://img.shields.io/badge/React-19.0.0-22D3EE?style=flat-square&logo=react&logoColor=100D24)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite-6.0.0-8B5CF6?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4.0.0-38BDF8?style=flat-square&logo=tailwindcss&logoColor=100D24)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.170.6-34D399?style=flat-square&logo=fastapi&logoColor=100D24)](https://fastapi.tiangolo.com/)
[![Scikit-learn](https://img.shields.io/badge/Scikit--learn-1.10.0-FBBF24?style=flat-square&logo=scikitlearn&logoColor=100D24)](https://scikit-learn.org/)
[![PostgreSQL Neon](https://img.shields.io/badge/PostgreSQL-Neon-34D399?style=flat-square&logo=postgresql&logoColor=100D24)](https://neon.tech/)
[![Gemini Primary](https://img.shields.io/badge/LLM-Gemini_3.5_Flash--Lite-8B5CF6?style=flat-square)](https://ai.google.dev/)
[![Groq Fallback](https://img.shields.io/badge/Fallback-Groq_gpt--oss--20b-FB7185?style=flat-square)](https://groq.com/)

![SpendWise AI Dashboard](docs/screenshots/dashboard.png)

---

## 1. The Problem

Brands and agencies frequently allocate influencer budgets using surface-level heuristics—primarily raw follower counts, anecdotal creator shortlists, and flat percentage splits—creating systemic spend inefficiency:

- **Follower counts poorly approximate post performance:** Engagement distributions across Instagram creators exhibit extreme right-skew and wide variance across Nano, Micro, Mid-tier, and Macro cohorts, as well as selection differences between sponsored and organic posts.
- **Qualitative copy and quantitative budgeting live in silos:** Campaign briefs, emotional tone alignment, creator fee quotes, and budget constraints are rarely evaluated inside a single coherent decision loop.
- **Black-box AI recommendations erode trust:** Generic LLM prompts often hallucinate reach, impressions, conversion lifts, or financial ROI without grounding numbers in trained models or deterministic math.

---

## 2. Our Solution

SpendWise AI transforms campaign planning into an **auditable, evidence-backed decision pipeline** where every number has clear provenance and every strategic recommendation explains verified system outputs:

- **Trained ML Engagement Prediction (`Zenodo V1 + V2`):** Creator-grouped HistGradientBoosting models predict single-post **likes** and **comments** from follower count and sponsorship status—and explicitly refuse to fabricate views, reach, or ROI.
- **Emotion-Aware Content Intelligence (`InfluEmo`):** A Plutchik 8-emotion, sentiment polarity, and Shannon entropy engine benchmarked over **1,859,046** sequential word tokens across four domains (`AI`, `Climate`, `Fashion`, `Journalist`).
- **Exact Constrained Portfolio Optimization (`0-1 Branch-and-Bound`):** Solves for the mathematically optimal creator subset within an INR budget ceiling, min/max creator bounds, and optional tier locks.
- **Resilient Dual-Provider AI Routing (`Gemini Primary + Groq Fallback`):** Routes structured JSON campaign synthesis through Google Gemini (`gemini-3.5-flash-lite`) with gated automatic fallback to Groq (`openai/gpt-oss-20b`) on transient rate-limit, timeout, or availability errors.
- **Explainable Three-Member AI Decision Council:** Generates independent **Growth Strategist**, **Brand & Risk Auditor**, and **Budget & Portfolio Lead** perspectives grounded strictly in ML, InfluEmo, and Branch-and-Bound outputs.
- **Persistent Neon PostgreSQL Workspace:** Stores campaign briefs, timestamped ML prediction histories, and AI Council analyses with Alembic migrations and relational integrity.

---

## 3. Signature Innovations

| Capability | Status | Technical Implementation |
| --- | --- | --- |
| **Adaptive Campaign Intelligence Engine** | **Implemented** | Multi-stage backend orchestrator (`backend/services/intelligence_service.py` + `ml_service.py`) combining ML inference, InfluEmo lexical scoring, and deterministic portfolio optimization into structured LLM context. |
| **InfluEmo Emotion & Entropy Analyzer** | **Implemented** | Memory-bounded chunked streaming (`ml/src/emotion_intelligence.py`, `ml/src/emotion_lexicon.py`) computing 8 Plutchik emotions, positive/negative/neutral shares, and Shannon entropy (`0–3` bits) over 1.859M tokens. |
| **Exact 0-1 Branch-and-Bound Optimizer** | **Implemented** | Deterministic solver (`ml/src/portfolio_optimizer.py`) evaluating up to `24` creator candidates under INR budget, min/max creator, and tier constraints, returning optimal + alternative trade-off portfolios. |
| **Evidence-Backed AI Decision Council** | **Implemented** | Pydantic-validated 3-member council (`Growth Strategist`, `Brand & Risk Auditor`, `Budget & Portfolio Lead`) in `backend/services/gemini_service.py` with strict anti-hallucination system rules and Gemini/Groq attribution. |
| **What-if Campaign Studio** | **Implemented** | Side-by-side ephemeral Scenario A vs. Scenario B sandbox (`frontend/src/components/WhatIfStudioView.jsx`) with debounced live ML, InfluEmo, and sensitivity curve exploration that persists to Neon only when explicitly applied. |
| **Interactive Intelligence Network DAG** | **Implemented** | Expandable 6-node provenance graph (`frontend/src/components/IntelligenceNetworkPanel.jsx`) embedded in Dashboard, Campaign Summary, and AI Decision Council showing live node states and tabular matrix inspection. |
| **EnCode Multi-Agent Automation** | **Planned** | Autonomous **Trend Scout** ingestion, live **Influencer Intel** creator discovery, and longitudinal post-campaign **Campaign Auditor** feedback loops (see [EnCode Alignment](#15-encode-2027-problem-statement-alignment)). |

---

## 4. System Architecture

```mermaid
flowchart LR
    UI["React 19 + Vite 6 + Tailwind 4<br/>(Dashboard, Builder, Content Lab, What-if Studio,<br/>Portfolio Simulator, Decision Council, Reports)"]
    API["FastAPI Backend (:8000)<br/>Routers: /api/campaigns, /api/ml, /api/ai, /api/intelligence, /api/content, /api/optimizer"]

    subgraph ML["Quantitative & Content Engines (CPU Bounded)"]
        ZML["Zenodo ML V1 & V2<br/>(HistGradientBoosting Likes & Comments)"]
        EMO["InfluEmo Emotion Engine<br/>(Plutchik 8-Emotion + Entropy)"]
        OPT["0-1 Branch-and-Bound Solver<br/>(Constrained INR Portfolio Optimizer)"]
    end

    subgraph LLM["Structured AI Council Router"]
        GEM["Primary: Google Gemini<br/>(gemini-3.5-flash-lite)"]
        GROQ["Fallback: Groq API<br/>(openai/gpt-oss-20b)"]
    end

    DB[("Neon PostgreSQL<br/>SQLAlchemy 2 + psycopg3 + Alembic<br/>campaigns · ml_predictions · ai_analyses")]

    UI <-->|"REST JSON"| API
    API --> ZML
    API --> EMO
    API --> OPT
    OPT --> ZML
    API -->|"Verified Evidence Context"| GEM
    GEM -.->|"Retryable Transient Failure Only<br/>(429 / Timeout / 5xx)"| GROQ
    API <-->|"Relational + JSONB Persistence"| DB
```

### Component Responsibilities & Data Flow
1. **Frontend Workspace (`frontend/src/`):** Single-page React 19 application featuring route-level lazy loading (`React.lazy` + `Suspense`), URL query synchronization, zero-dependency custom SVG visualizations, and localStorage UI preference caching (`influencerFollowers`, `sponsored`) alongside Neon PostgreSQL primary storage.
2. **FastAPI Service (`backend/main.py`, `backend/routers/`):** Validates every input with Pydantic (`schemas.py`), serves ML predictions (`ml_service.py`), InfluEmo scoring and Branch-and-Bound optimization (`intelligence_service.py`), LLM orchestration (`gemini_service.py`, `groq_service.py`), and CRUD persistence (`campaign_service.py`).
3. **Database Layer (`backend/database.py`, `backend/models.py`, `backend/alembic/`):** Three normalized PostgreSQL tables in Neon—`campaigns`, `ml_predictions`, and `ai_analyses`—with foreign keys, cascade deletes, and JSONB storage for structured AI Council analyses.

---

## 5. Datasets & Modular Corpus Architecture

Full data dictionary and audit: [`ml/reports/DATA_DICTIONARY.md`](ml/reports/DATA_DICTIONARY.md) and [`ml/reports/phase1_data_intelligence.json`](ml/reports/phase1_data_intelligence.json).

### A. Zenodo Instagram Sponsored & Unsponsored Dataset
- **Raw Source Files (`ml/data/raw/zenodo/`):**
  - `sponsored_posts.csv`: **29,425** rows × 5 columns (`user_id`, `user_followers`, `likes`, `comments`, `id`), `16,626` unique creators, `96` missing `user_followers`.
  - `unsponsored_posts.csv`: **28,779** rows × 5 columns (`user_id`, `user_followers`, `likes`, `comments`, `id`), `23,573` unique creators, `268` missing `user_followers`.
  - Combined raw total: **58,204** rows across **40,170** unique creators (`29` creators appear in both files).
- **Processed Dataset (`ml/data/processed/creator_posts.csv`):**
  - **57,840** processed posts across **39,880** unique creators (`29,329` sponsored, `28,511` unsponsored).
  - `364` rows with missing `user_followers` were dropped rather than imputed; `357` zero-follower posts were retained and flagged; `0` duplicate post IDs and `0` negative values.

### B. InfluEmo Token Research Corpus
- **Raw Source Files (`ml/data/raw/influemo/`):**
  - **1,859,046** sequential word-token records (`WordIndex`, `likesCount`, `word`) across 4 research domains (`1,859,045` non-null word tokens scored; `1` missing word in `Fashion_Tokens.csv`; `305,570` tokens with `likesCount == -1` denoting hidden Instagram like counts):
    - **AI** (`AI_Tokens.txt`): `864,749` tokens (`55,708` unique)
    - **Climate** (`Climate_Tokens.csv`): `379,972` tokens (`29,281` unique)
    - **Fashion** (`Fashion_Tokens.csv`): `486,232` raw / `486,231` non-null tokens (`39,010` unique)
    - **Journalist** (`Journalist_Tokens.csv`): `128,093` tokens (`15,731` unique)
- **Eight Plutchik Emotion Dimensions (`ml/src/emotion_lexicon.py`):** `joy`, `trust`, `anticipation`, `surprise`, `fear`, `sadness`, `disgust`, `anger`, plus positive/negative/neutral sentiment polarity and Shannon emotional entropy.

### Why Zenodo and InfluEmo Remain Modular (Never Force-Merged)
Zenodo provides **post-level** records (`id`, `user_id`, `user_followers`, `likes`, `comments`, `sponsored`), whereas InfluEmo provides **isolated sequential word tokens** (`WordIndex`, `likesCount`, `word`) with **no** `post_id`, `user_id`, `user_followers`, `comments`, `sponsored` flag, or timestamps. Because they share zero join keys, SpendWise AI keeps them architecturally decoupled: Zenodo trains the quantitative engagement models, while InfluEmo powers the independent lexical emotion and content-resonance benchmark.

### Original Dataset Citations in Project Documentation
- **Zenodo Dataset:** Referenced in [`ml/README.md`](ml/README.md) and [`ml/reports/data_quality_report.md`](ml/reports/data_quality_report.md) as the Zenodo *Sponsored and Unsponsored Posts on Instagram* dataset (`sponsored_posts.csv`, `unsponsored_posts.csv`).
- **InfluEmo Corpus:** Referenced in [`ml/reports/DATA_DICTIONARY.md`](ml/reports/DATA_DICTIONARY.md) and [`ml/reports/COMPETITION_REPORT.md`](ml/reports/COMPETITION_REPORT.md) via its four domain token files (`AI_Tokens.txt`, `Climate_Tokens.csv`, `Fashion_Tokens.csv`, `Journalist_Tokens.csv`).
- *Note:* Existing project documentation does not record external dataset DOIs, license identifiers, or upstream download URLs.

---

## 6. Machine Learning Methodology & Honest Results

Sources: [`ml/src/feature_engineering.py`](ml/src/feature_engineering.py), [`ml/src/train.py`](ml/src/train.py), [`ml/src/train_v2.py`](ml/src/train_v2.py), and [`ml/reports/evaluation_v2_report.json`](ml/reports/evaluation_v2_report.json).

### Feature Engineering & Leakage Prevention
- **Features Used (`5`):** `user_followers`, `sponsored` (`0`/`1`), `log_user_followers` (`log1p(user_followers)`), `is_zero_followers`, and `sponsored_x_log_followers`.
- **Intentionally Excluded:** `id`, `user_id`, `creator_historical_avg_likes`, `creator_historical_avg_comments`, and `creator_historical_post_count` (neither dataset provides timestamps, `58.5%` of raw rows belong to single-post creators, and grouped holdout splits evaluate unseen creators at cold-start inference time).

### Creator-Grouped Validation & Candidate Modeling
- **Holdout Split:** `GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)` grouped by `user_id` → **46,421** training posts (`31,904` creators) and **11,419** holdout posts (`7,976` creators) with **0** overlapping creators.
- **Cross-Validation:** 5-fold `GroupKFold` grouped strictly by `user_id`.
- **Candidate Experiments:** `DummyRegressor(strategy="median")`, `RandomForestRegressor`, `ExtraTreesRegressor`, and `HistGradientBoostingRegressor` variants wrapped in `TransformedTargetRegressor(func=np.log1p, inverse_func=np.expm1)` to stabilize heavy right-skew (`likes` up to `1,448,420`; `comments` up to `36,817`).
- **Model V1 (`ml/models/`):** Preserved `HistGradientBoostingRegressor` (`likes_model.joblib`, `comments_model.joblib`).
- **Model V2 (`ml/models/v2/`):** Regularized `hgb_log1p_regularized` (`max_iter=250`, `max_depth=5`, `max_leaf_nodes=23`, `min_samples_leaf=30`, `l2_regularization=2.0`, `learning_rate=0.04`), selected by lowest 5-fold creator-grouped CV RMSLE with MAE tiebreaker.

### V1 vs. V2 Holdout & 5-Fold GroupKFold Results

| Target | Model | Test MAE | Test RMSE | Test RMSLE | Test R² | 5-Fold GroupCV RMSLE |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Likes** | `median_baseline` | 386.3191 | 13,696.4488 | 1.9454 | -0.0007 | 1.9081 ± 0.0305 |
| **Likes** | **V1 Preserved (`likes_model.joblib`)** | 353.7483 | 13,580.5666 | 1.4731 | 0.0161 | — |
| **Likes** | **V2 Selected (`hgb_log1p_regularized`)** | **353.8662** | **13,579.9500** | **1.4721** | **0.0162** | **1.2725 ± 0.0277** |
| **Comments** | `median_baseline` | 20.1561 | 366.9029 | 1.5125 | -0.0028 | 1.4786 ± 0.0157 |
| **Comments** | **V1 Preserved (`comments_model.joblib`)** | 19.4585 | 365.0629 | 1.1968 | 0.0073 | — |
| **Comments** | **V2 Selected (`hgb_log1p_regularized`)** | **19.4443** | **365.0646** | **1.1942** | **0.0073** | **1.1290 ± 0.0156** |

### Honest Assessment & Scope Boundaries
- **Marginal V2 Improvement:** Model V2 achieves marginal holdout RMSLE reductions over V1 (`-0.0010` Likes, `-0.0026` Comments) rather than a dramatic accuracy breakthrough.
- **Why R² Is Low:** Extreme viral outliers among Macro accounts (`500K+`, 92 holdout posts with Likes MAE `24,827.48`) dominate raw squared-error R² when predicting solely from follower count and sponsorship flag, even though log-space error (`RMSLE`) improves substantially over the median baseline.
- **No Chronological Validation:** Explicitly unsupported (`chronological_validation.supported = false`) because neither Zenodo nor InfluEmo contains verified post timestamps.
- **Prediction Scope:** Predicts expected single-post **likes and comments only**—never views, reach, impressions, clicks, conversions, or ROI.

---

## 7. Constrained Portfolio Optimization Engine

Implemented in [`ml/src/portfolio_optimizer.py`](ml/src/portfolio_optimizer.py) and exposed via `POST /api/optimizer/portfolio`:

- **Algorithm:** Exact **0-1 Branch-and-Bound** search sorted by objective-utility-per-INR with suffix upper-bound pruning (`MAX_EXACT_CANDIDATES = 24` candidates per run).
- **Hard Constraints Enforced:**
  - Total creator fees `<= total_budget_inr`
  - Creator count within `[min_creators, max_creators]`
  - Optional `required_tiers` (`Nano`, `Micro`, `Mid-tier`, `Macro`) and `tier_max_counts`
- **Outputs:**
  - **Primary Optimal Portfolio:** Maximizes objective-weighted ML engagement (`Engagement`, `Conversions`, or `Awareness`) within budget.
  - **Alternative Portfolios:** Surfaces distinct trade-offs including **Cost-Efficient Alternative** (highest engagement per ₹1,000 spent) and **Diversified Creators Alternative** (broader tier coverage).
- **Pricing Transparency:** SpendWise AI has no scraped or public creator rate-card database. Production runs accept user-entered creator fee quotes; bundled presets from `GET /api/optimizer/demo-candidates` are flagged as **`is_synthetic_demo: true`** and labeled **Synthetic Demo Pricing** throughout the UI and AI Council prompts.

---

## 8. AI Providers & Structured Reliability

Implemented in [`backend/services/gemini_service.py`](backend/services/gemini_service.py) and [`backend/services/groq_service.py`](backend/services/groq_service.py):

- **Primary Provider:** Google Gemini (`gemini-3.5-flash-lite`) via `google-genai` using native JSON Schema structured output (`GeminiAnalysisPayload`).
- **Gated Optional Fallback:** Groq (`openai/gpt-oss-20b`) via `https://api.groq.com/openai/v1/chat/completions` with strict recursive JSON Schema enforcement (`additionalProperties: false`, all fields required).
- **Strict Fallback Triggering:** Groq is invoked **only** when Gemini raises a transient retryable error (`GeminiRateLimitError`, `GeminiTimeoutError`, `GeminiUnavailableError`) and `GROQ_API_KEY` is configured. Auth, config, and validation errors never trigger fallback.
- **Transparent Attribution:** Responses persist and display exact `provider_used`, `model_used`, `fallback_used`, and `fallback_reason` metadata. API keys are loaded strictly from environment variables and never logged or serialized.

---

## 9. Product Modules (Actual Screenshots)

### Dashboard & Expandable Intelligence Network
Asymmetrical Chromatic Intelligence hero, live Neon telemetry, varied KPI cards, Neon campaign ledger, quick ML estimator, and expandable 6-node provenance DAG.
![Dashboard](docs/screenshots/dashboard.png)

### Campaign Builder
Four-step brief configurator with accessible radio groups, inline validation, live ML attachment, and sticky live brief telemetry rail.
![Campaign Builder](docs/screenshots/campaign-builder.png)

### Content Intelligence & Plutchik 8-Emotion Radar
Campaign brief emotion scorer with dark radial resonance gauge, 4-domain InfluEmo comparison (`AI`, `Climate`, `Fashion`, `Journalist`), 8-emotion Plutchik radar, sentiment polarity bar, entropy gauge, and Zenodo V1 vs. V2 benchmark.
![Content Intelligence](docs/screenshots/content-intelligence.png)
![Plutchik 8-Emotion Radar](docs/screenshots/plutchik-radar.png)

### Portfolio Simulator
Split-screen Branch-and-Bound optimization workspace with tier locks, synthetic pricing warnings, INR allocation donut + stacked bar, creator fee vs. predicted engagement scatter plot, and alternative portfolio comparison.
![Portfolio Simulator](docs/screenshots/portfolio-simulator.png)

### What-if Campaign Studio
Dual-track Scenario A (Cyan) vs. Scenario B (Violet) sandbox with debounced sliders, live delta strip, follower sensitivity curve, and explicit handoff to Campaign Builder without automatic Neon writes.
![What-if Campaign Studio](docs/screenshots/whatif-studio.png)

### AI Decision Council
Three distinct council personalities (**Growth Strategist**, **Brand & Risk Auditor**, **Budget & Portfolio Lead**) with expandable quantitative evidence cards, stance comparison derived directly from returned responses, and Gemini/Groq attribution.
![AI Decision Council](docs/screenshots/ai-decision-council.png)

### Executive Intelligence Reports
Print/PDF-ready campaign dossier combining Neon history, InfluEmo sub-scores, Branch-and-Bound tables/charts, AI Council synthesis, model benchmarks, CSV export, and JSON bundle export.
![Reports](docs/screenshots/reports.png)

---

## 10. Verified Tech Stack

Versions verified directly against [`frontend/package.json`](frontend/package.json) and the repository Python environment (`backend/requirements.txt`):

| Layer | Technology | Verified Version | Purpose |
| --- | --- | --- | --- |
| **Frontend UI** | React + ReactDOM | `^19.0.0` | Component UI, `React.lazy` + `Suspense` route splitting |
| **Build & Styling** | Vite + Tailwind CSS | `^6.0.0` / `^4.0.0` | Fast HMR/bundling and Chromatic Intelligence design tokens |
| **Data Visualization** | Custom React + SVG | `0` external deps | Radar, Scatter, Donut, Sensitivity Curve, and Network DAG |
| **Backend API** | FastAPI + Uvicorn | `0.170.6` / `0.58.0` | Async REST API and OpenAPI schema validation |
| **Validation** | Pydantic | `2.14.4` | Strict request/response and LLM JSON Schema validation |
| **Persistence** | SQLAlchemy + psycopg + Alembic | `2.1.10` / `3.3.11` / `1.20.1` | Neon PostgreSQL ORM, JSONB history, and schema migrations |
| **ML & Data** | Scikit-learn + Pandas + NumPy + Joblib | `1.10.0` / `3.1.2` / `2.6.0` / `1.6.0` | V1/V2 engagement models, InfluEmo streaming, Branch-and-Bound |
| **AI Providers** | `google-genai` + Groq REST (`requests`) | `3.12.0` / `2.34.2` | Gemini primary (`gemini-3.5-flash-lite`) + Groq fallback (`openai/gpt-oss-20b`) |

---

## 11. Project Structure

```text
spendwise-ai/
├── README.md
├── docs/
│   └── screenshots/                    # Real captured UI screenshots
├── backend/
│   ├── .env.example                    # Safe environment template (secrets ignored via .gitignore)
│   ├── alembic.ini
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 0001_initial_schema.py  # campaigns, ml_predictions, ai_analyses tables
│   ├── database.py                     # Neon PostgreSQL SQLAlchemy engine & session setup
│   ├── main.py                         # FastAPI app, CORS, /health, /health/db
│   ├── models.py                       # ORM models (Campaign, MLPrediction, AIAnalysis)
│   ├── requirements.txt
│   ├── schemas.py                      # Strict Pydantic request/response & council schemas
│   ├── routers/
│   │   ├── ai.py                       # POST /api/ai/analyze-campaign
│   │   ├── campaigns.py                # CRUD + persisted prediction/analysis endpoints
│   │   ├── intelligence.py             # Overview, InfluEmo analyze, demo & portfolio endpoints
│   │   └── ml.py                       # POST /api/ml/predict
│   ├── services/
│   │   ├── campaign_service.py
│   │   ├── gemini_service.py           # Gemini primary + gated Groq fallback orchestrator
│   │   ├── groq_service.py             # Groq OpenAI-compatible structured JSON client
│   │   ├── intelligence_service.py
│   │   └── ml_service.py
│   └── tests/
│       └── test_llm_fallback.py        # 7 integration & fallback unit tests
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx                     # URL-synced shell, lazy views, command palette, toasts
│       ├── index.css                   # Chromatic Intelligence theme, print & reduced-motion CSS
│       ├── main.jsx
│       ├── utils/
│       │   ├── api.js
│       │   ├── migration.js            # Legacy localStorage -> Neon PostgreSQL one-time migration
│       │   └── storage.js
│       └── components/
│           ├── AIAnalysisCards.jsx
│           ├── AIDecisionCouncilView.jsx
│           ├── AnimatedNumber.jsx
│           ├── CampaignBuilderView.jsx
│           ├── CampaignSummaryView.jsx
│           ├── CommandPaletteModal.jsx
│           ├── ContentIntelligenceView.jsx
│           ├── DashboardView.jsx
│           ├── Icons.jsx
│           ├── IntelligenceNetworkPanel.jsx
│           ├── MLPredictionPanel.jsx
│           ├── PortfolioSimulatorView.jsx
│           ├── ReportsView.jsx
│           ├── Sidebar.jsx
│           ├── Skeletons.jsx
│           ├── ToastBanner.jsx
│           ├── WhatIfStudioView.jsx
│           └── charts/
│               ├── BudgetAllocationCharts.jsx
│               ├── FollowerSensitivityChart.jsx
│               ├── ModelEvaluationChart.jsx
│               ├── PortfolioScatterChart.jsx
│               └── PlutchikRadarChart.jsx
└── ml/
    ├── README.md
    ├── data/
    │   ├── raw/
    │   │   ├── zenodo/                 # sponsored_posts.csv, unsponsored_posts.csv
    │   │   └── influemo/               # AI_Tokens.txt, Climate/Fashion/Journalist_Tokens.csv
    │   └── processed/
    │       └── creator_posts.csv       # 57,840 cleaned posts
    ├── models/                         # V1 models (likes_model.joblib, comments_model.joblib)
    │   └── v2/                         # V2 models (likes_v2_model.joblib, comments_v2_model.joblib)
    ├── models_backup/
    ├── reports/
    │   ├── COMPETITION_REPORT.md
    │   ├── DATA_DICTIONARY.md
    │   ├── data_quality_report.{json,md}
    │   ├── evaluation_report.json
    │   ├── evaluation_v2_report.json
    │   ├── influemo_emotion_profiles.json
    │   ├── phase1_data_intelligence.json
    │   └── preprocessing_report.json
    ├── src/
    │   ├── emotion_intelligence.py
    │   ├── emotion_lexicon.py
    │   ├── evaluation.py
    │   ├── feature_engineering.py
    │   ├── inspect_data.py
    │   ├── phase1_data_intelligence.py
    │   ├── portfolio_optimizer.py
    │   ├── predict.py
    │   ├── preprocessing.py
    │   ├── train.py
    │   └── train_v2.py
    └── tests/
        └── test_adaptive_engine.py
```

---

## 12. Local Setup

### Prerequisites
- Python `3.11+` (tested on Python `3.14` in `backend/.venv`)
- Node.js `20+` and `npm`
- A Neon PostgreSQL database (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`)
- A Google Gemini API key (`GEMINI_API_KEY`) and optional Groq API key (`GROQ_API_KEY`)

### 1. Configure Backend & Environment
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` with your credentials (**never commit `.env` or database connection strings to Git**):
```env
DATABASE_URL=postgresql://<user>:<password>@<neon-pooler-host>/<db>?sslmode=require
DATABASE_URL_UNPOOLED=postgresql://<user>:<password>@<neon-direct-host>/<db>?sslmode=require
GEMINI_API_KEY=<your-gemini-api-key>
GROQ_API_KEY=<optional-groq-api-key>
```

### 2. Run Alembic Migrations & Start FastAPI
```bash
# Inside backend/ with .venv activated
alembic upgrade head
uvicorn main:app --reload --port 8000
```
Verify backend health:
- `http://127.0.0.1:8000/health`
- `http://127.0.0.1:8000/health/db`

### 3. Install & Start Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** (CORS in `backend/main.py` permits `http://localhost:5173` and `http://127.0.0.1:5173`).

---

## 13. Testing & Reproducibility

### Automated Tests & Production Build
- **ML Adaptive Engine Suite (`5/5` passing):**
  ```bash
  PYTHONPATH=ml/src backend/.venv/bin/python3 -m unittest discover -s ml/tests -v
  ```
- **Backend LLM Fallback Suite (`6/7` methods passing in latest run):**
  ```bash
  backend/.venv/bin/python3 -m unittest discover -s backend/tests -v
  ```
  *Observed status:* `6/7` test methods pass (`test_gemini_success_does_not_call_groq`, `test_non_retryable_errors_never_trigger_groq_fallback`, `test_missing_groq_key_preserves_gemini_only_behavior`, `test_invalid_groq_structured_response_maps_to_validation_error`, `test_both_providers_unavailable_returns_http_503_via_api`, `test_invalid_campaign_input_returns_422_without_calling_providers`). In `test_retryable_gemini_failures_trigger_live_groq_fallback` (which makes live requests to `api.groq.com`), the `GeminiRateLimitError` and `GeminiTimeoutError` subtests passed while the `GeminiUnavailableError` subtest returned an upstream `Groq API rejected the request (HTTP 400)`.
- **Frontend Production Build:**
  ```bash
  cd frontend && npm run build
  ```
  *Observed output:* `55 modules transformed` in `368ms` (`index` bundle `309.64 kB` / `91.51 kB` gzip; lazy view chunks `2.96 kB`–`23.25 kB`).

### Reproducing ML Artifacts & Reports
Run from the repository root:
```bash
python3 ml/src/inspect_data.py
python3 ml/src/preprocessing.py
python3 ml/src/phase1_data_intelligence.py
python3 ml/src/train.py
python3 ml/src/train_v2.py
python3 ml/src/emotion_intelligence.py
```
Sample CLI inference:
```bash
python3 ml/src/predict.py --followers 25000 --sponsored 1
```

---

## 14. Resource Efficiency

- **ML V2 Training Peak RSS:** **`258.84 MiB`** (`n_jobs=1`, `61.6s` total runtime, well under the `768 MiB` target documented in `ml/reports/evaluation_v2_report.json`).
- **InfluEmo Corpus Streaming Peak RSS:** **`134.53 MiB`** (`chunksize=200_000` streaming over `1,859,046` tokens).
- **Backend-Only Runtime RSS:** **`275.30 MiB`** (per `ml/reports/COMPETITION_REPORT.md` with V1 + V2 models, InfluEmo profiles, and optimizer loaded).
- **Full-Stack Browser + Backend Runtime Audit:** **`537.48 MB` combined RSS** across FastAPI (`237,968 KB`), Vite preview (`83,808 KB`), and Headless Chrome (`228,608 KB`), with `4.08 MB` Chrome JS heap used and `0` console/runtime exceptions.
- **Zero Visualization Bloat:** All 5 charts and the Intelligence Network DAG are built with native React + SVG (`0` external charting or animation libraries).

---

## 15. Limitations & Responsible Use

1. **Weak Raw Engagement R²:** Holdout R² (`0.0162` Likes, `0.0073` Comments) reflects high intrinsic viral variance when predicting solely from follower count and sponsorship flag.
2. **Missing Timestamps & Chronological Validation:** Neither Zenodo nor InfluEmo includes verified post timestamps, so temporal/chronological backtesting is unsupported.
3. **No Calibrated Prediction Intervals:** Models emit point predictions (`likes`, `comments`) rather than calibrated confidence intervals or conformal bounds.
4. **No Public Creator Pricing Database:** Neither corpus contains creator rate cards; production users must supply actual quotes.
5. **Synthetic Demo Pricing Only:** Bundled candidate fees from `/api/optimizer/demo-candidates` are synthetic placeholders for demonstration and are explicitly marked as such.
6. **No Reach, View, or ROI Forecasting:** SpendWise AI never claims to predict impressions, views, click-through rates, conversions, or financial ROI.
7. **Lexicon vs. Classifier:** The InfluEmo analyzer is a deterministic Plutchik word-token lexicon scorer, not a fine-tuned contextual emotion classifier; domain alignment does not prove causal engagement lift.
8. **Anomaly Signals ≠ Fraud Accusation:** Unusual engagement ratios or low resonance scores should be treated strictly as review signals for human vetting, never as accusations of creator fraud.
9. **Creator Anonymization:** Competition submissions and reports must keep dataset `user_id` values anonymized and never surface private creator identities.

---

## 16. EnCode 2027 Problem Statement Alignment

| EnCode Requirement | Status | Current Evidence in SpendWise AI |
| --- | --- | --- |
| **AI-Native Campaign Planning** | **Implemented** | End-to-end workspace (`Campaign Builder` → `ML Predictor` → `InfluEmo` → `Optimizer` → `AI Council` → `Reports`) persisted in Neon. |
| **Trained Prediction Models** | **Implemented** | Creator-grouped V1 & V2 `HistGradientBoostingRegressor` models trained on `57,840` Zenodo posts. |
| **Explainable Creator Selection** | **Implemented** | Objective score utility, fee-vs-engagement scatter plot, and 3-member AI Council rationales grounded in numeric evidence. |
| **Budget Optimization** | **Implemented** | Exact 0-1 Branch-and-Bound solver enforcing INR caps, creator bounds, and tier constraints (`<= 24` candidates). |
| **Technical Reproducibility** | **Implemented** | Deterministic `random_state=42` training scripts, saved JSON evaluation reports, Alembic migrations, and unit tests. |
| **Influencer Intel** | **Partial** | Supports custom candidate entry, ML scoring, and tier categorization; lacks live automated creator discovery/scraping. |
| **Campaign Auditor** | **Partial** | `Brand & Risk Auditor` council seat audits brief & disclosure risks pre-launch; lacks automated post-campaign KPI auditing. |
| **Manager Feedback & Plan Adaptation** | **Partial** | Interactive `What-if Studio`, brief editing, re-analysis, and portfolio re-attachment exist; lacks structured reinforcement/feedback capture loop. |
| **Trend Scout** | **Planned** | Static 4-domain InfluEmo corpus benchmarks exist, but real-time trend ingestion is not yet built. |
| **Prediction Uncertainty** | **Planned / Constrained** | Cross-validation std (`1.2725 ± 0.0277`) is reported at cohort level; per-prediction quantile/conformal intervals are not yet implemented. |

---

## 17. Roadmap

- **Three-Agent EnCode Architecture Expansion:**
  - **Trend Scout Agent:** Ingest live category & format momentum signals beyond the static InfluEmo corpus.
  - **Influencer Intel Agent:** Integrate verified creator discovery, authenticity screening, and real rate-card connectors with explicit data-source provenance.
  - **Campaign Auditor Agent:** Track post-launch deliverables and compare predicted vs. observed post outcomes over time.
- **Uncertainty Quantification:** Add quantile/conformal prediction intervals to `ml/src/train_v2.py` and surface confidence bands across Dashboard, What-if Studio, and Portfolio Simulator.
- **Longitudinal Validation:** Benchmark chronological holdout splits once timestamped campaign data is available.

---

## 18. Contribution & Attribution

- **Datasets Documented in Repository:** Zenodo *Sponsored and Unsponsored Posts on Instagram* (`ml/data/raw/zenodo/`) and InfluEmo sequential token datasets (`ml/data/raw/influemo/`), paired with Plutchik's 8-emotion taxonomy (`ml/src/emotion_lexicon.py`).
- **Open-Source Technologies:** Built with React, Vite, Tailwind CSS, FastAPI, Pydantic, SQLAlchemy, Alembic, psycopg, scikit-learn, pandas, NumPy, and Joblib, alongside Google Gemini and Groq inference APIs.

---

## 19. Closing Summary

SpendWise AI takes a disciplined approach to **"Spend It Right"**: instead of wrapping a single LLM prompt around unverified marketing claims, it separates quantitative ML estimation, descriptive emotion intelligence, exact combinatorial budget math, and structured multi-perspective AI reasoning into one transparent workspace—so every rupee allocated can be traced, explained, and defended.
