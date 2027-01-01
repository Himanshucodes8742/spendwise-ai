# SpendWise AI — Phase 1 Data Intelligence & Data Dictionary

## 1. Dataset Inventory

### A. Zenodo Instagram Sponsored & Unsponsored Posts
- **Raw Sponsored (`sponsored_posts.csv`)**: `29,425` rows, `16,626` unique creators, 96 missing `user_followers`.
- **Raw Unsponsored (`unsponsored_posts.csv`)**: `28,779` rows, `23,573` unique creators, 268 missing `user_followers`.
- **Processed (`creator_posts.csv`)**: `57,840` rows, `39,880` unique creators, 0 nulls, 0 duplicate IDs.
- **Sponsorship coverage**: `sponsored=1` (29,329), `sponsored=0` (28,511).
- **Creator IDs / Timestamps**: `user_id` available (`True`), timestamps NOT available (`False`).

### B. InfluEmo Token Research Files
- **Total token rows**: `1,859,046` across 4 category files (`305,570` tokens have `likesCount == -1`, representing hidden Instagram like counts).
- **Granularity**: Individual sequential word tokens (`WordIndex` runs `1..N` across each file without resetting; **no post ID**, **no `user_id`**, **no timestamp**, **no sponsorship flag**, and **no precomputed emotion/sentiment/entropy columns**).

| Category | File | Token Rows | Unique Words | Missing Words | `likesCount == -1` Tokens | Approx `likesCount` Runs |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| AI | `AI_Tokens.txt` | 864,749 | 55,708 | 0 | 47,590 | 12,921 |
| Climate | `Climate_Tokens.csv` | 379,972 | 29,281 | 0 | 85,353 | 3,591 |
| Fashion | `Fashion_Tokens.csv` | 486,232 | 39,010 | 1 | 164,883 | 14,232 |
| Journalist | `Journalist_Tokens.csv` | 128,093 | 15,731 | 0 | 7,744 | 3,326 |

## 2. Schema & Compatibility Findings
- **Can InfluEmo and Zenodo be directly merged?** **No.** They share zero join keys (`Zenodo` has `id`, `user_id`, `user_followers`, `likes`, `comments`, `sponsored`; `InfluEmo` has `WordIndex`, `likesCount`, `word` by category).
- **Emotion / Sentiment / Entropy availability**: None are pre-computed in InfluEmo; all 8 emotion dimensions, sentiment shares, and Shannon entropy must be calculated in Phase 2.
- **Creator profile completeness**: Neither dataset contains complete creator profiles (no pricing/fees, handle names, reach/views/conversions, or timestamps).

## 3. Data Dictionary

### `ml/data/processed/creator_posts.csv` (Zenodo)
| Column | Type | Description |
| --- | --- | --- |
| `id` | `string` | Unique Instagram post identifier (never used as ML feature). |
| `user_id` | `string` | Unique creator identifier used strictly for creator-grouped splitting. |
| `user_followers` | `int64` | Creator follower count (`>= 0`, 357 zero-follower rows retained). |
| `sponsored` | `int64` | Source label (`1` = `sponsored_posts.csv`, `0` = `unsponsored_posts.csv`). |
| `likes` | `int64` | Post like count (`>= 0`). Primary target 1. |
| `comments` | `int64` | Post comment count (`>= 0`). Primary target 2. |

### `ml/data/raw/influemo/*` (InfluEmo)
| Column | Type | Description |
| --- | --- | --- |
| `WordIndex` | `int64` | 1-based sequential token index across the file (`1..N`). |
| `likesCount` | `int64` | Post like count associated with the token (`-1` indicates hidden/unavailable likes). |
| `word` | `string` | Lowercased/normalized caption word token (1 missing row in `Fashion_Tokens.csv`). |