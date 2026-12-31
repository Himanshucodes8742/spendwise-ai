# SpendWise AI — Zenodo Instagram Data Quality Report

## 1. File Verification & Shapes
- `ml/data/raw/zenodo/sponsored_posts.csv`: 29,425 rows × 5 columns
- `ml/data/raw/zenodo/unsponsored_posts.csv`: 28,779 rows × 5 columns
- Schemas match: `True` (`user_id, user_followers, likes, comments, id`)

## 2. Missing, Duplicate & Invalid Values
- Sponsored missing values: `{'user_id': 0, 'user_followers': 96, 'likes': 0, 'comments': 0, 'id': 0}`
- Unsponsored missing values: `{'user_id': 0, 'user_followers': 268, 'likes': 0, 'comments': 0, 'id': 0}`
- Sponsored duplicate post IDs (within file): `0`
- Unsponsored duplicate post IDs (within file): `0`
- Overlapping post IDs across both files: `0`
- Sponsored negative values: `{'user_followers': 0, 'likes': 0, 'comments': 0}`
- Unsponsored negative values: `{'user_followers': 0, 'likes': 0, 'comments': 0}`
- Zero-follower posts: sponsored=`268`, unsponsored=`89`

## 3. Creator Counts & Overlap
- Unique creators in sponsored: `16,626` (multi-post creators: `3,966`, max posts: `317`)
- Unique creators in unsponsored: `23,573` (multi-post creators: `2,167`, max posts: `52`)
- Total unique creators combined: `40,170`
- Creators appearing in BOTH datasets: `29`

## 4. Key Distributions (Min / Median / P95 / Max)
### Sponsored
- `user_followers`: min=0, median=2016, p95=107685, max=22461425, mean=50230.53, zeros=268
- `likes`: min=0, median=64, p95=1281, max=1448420, mean=532.10, zeros=648
- `comments`: min=0, median=3, p95=101, max=36817, mean=29.70, zeros=8995

### Unsponsored
- `user_followers`: min=0, median=471, p95=16188, max=4263569, mean=5477.52, zeros=89
- `likes`: min=0, median=9, p95=172, max=83204, mean=60.85, zeros=2381
- `comments`: min=0, median=0, p95=11, max=888, mean=2.87, zeros=17599
