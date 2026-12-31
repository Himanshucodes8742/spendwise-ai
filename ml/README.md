# SpendWise AI — ML Engagement Pipeline

First real machine learning component for **SpendWise AI**, trained on the Zenodo *Sponsored and Unsponsored Posts on Instagram* dataset.

## Dataset

Source files (preserved unmodified in `ml/data/raw/zenodo/`):
- `sponsored_posts.csv`: **29,425** rows × 5 columns (`user_id`, `user_followers`, `likes`, `comments`, `id`)
- `unsponsored_posts.csv`: **28,779** rows × 5 columns (`user_id`, `user_followers`, `likes`, `comments`, `id`)
- Total raw rows: **58,204** across **40,170** unique creators (**29** creators appear in both raw files).

### Data Quality & Cleaning Decisions
- **Missing values**: `user_followers` was missing in **364** rows (96 sponsored, 268 unsponsored). These rows were dropped rather than fabricated.
- **Duplicates & negatives**: 0 duplicate post IDs and 0 negative values were found (defensive checks remain in `preprocessing.py`).
- **Zero-follower posts**: 357 rows had `user_followers == 0`; these were retained and flagged via `is_zero_followers`.
- **Processed dataset**: `ml/data/processed/creator_posts.csv` contains **57,840** rows (**29,329** sponsored, **28,511** unsponsored) across **39,880** unique creators.

## Feature Engineering & Leakage Prevention

Features used (`ml/src/feature_engineering.py`):
- `user_followers`
- `sponsored` (`1` for sponsored source file, `0` for unsponsored source file)
- `log_user_followers` (`log1p(user_followers)`)
- `is_zero_followers` (`1` if `user_followers == 0` else `0`)
- `sponsored_x_log_followers` (`sponsored * log_user_followers`)

Intentionally excluded to avoid target/creator leakage:
- `id` and `user_id` (identifiers are never predictive features)
- `creator_historical_avg_likes` / `creator_historical_avg_comments` (no timestamp column exists in the Zenodo CSVs, 58.5% of raw rows come from single-post creators, and test splits evaluate unseen creators)
- `creator_historical_post_count` (reflects scrape depth rather than real account post count and is unavailable at cold-start inference time)

## Models & Creator-Grouped Evaluation

- **Split**: `GroupShuffleSplit(test_size=0.2, random_state=42)` grouped by `user_id` -> **46,421** train rows (**31,904** creators) and **11,419** test rows (**7,976** creators), **0** overlapping creators.
- **Target modeling**: `RandomForestRegressor` and `HistGradientBoostingRegressor` wrap `log1p`/`expm1` via `TransformedTargetRegressor` to stabilize training under extreme right-skew (`likes` up to 1,448,420; `comments` up to 36,817).
- **Selection criterion**: Lowest overall test MAE (`RMSE` as tiebreaker).

Actual test metrics from `ml/reports/evaluation_report.json`:

### Likes Prediction
| Model | Overall MAE | Overall RMSE | Overall R² | Sponsored MAE / R² | Unsponsored MAE / R² |
| --- | ---: | ---: | ---: | ---: | ---: |
| `median_baseline` | 386.32 | 13,696.45 | -0.0007 | 702.34 / -0.0013 | 66.79 / -0.0040 |
| `random_forest` | 357.93 | **13,378.03** | **0.0453** | 651.29 / **0.0447** | 61.33 / **0.0872** |
| `hist_gradient_boosting` | **353.83** | 13,580.65 | 0.0161 | **643.42** / 0.0155 | **61.03** / 0.0614 |

### Comments Prediction
| Model | Overall MAE | Overall RMSE | Overall R² | Sponsored MAE / R² | Unsponsored MAE / R² |
| --- | ---: | ---: | ---: | ---: | ---: |
| `median_baseline` | 20.16 | 366.90 | -0.0028 | 36.90 / -0.0050 | 3.23 / -0.0150 |
| `random_forest` | 19.67 | **364.03** | **0.0129** | 36.06 / **0.0107** | 3.09 / **0.0165** |
| `hist_gradient_boosting` | **19.46** | 365.09 | 0.0071 | **35.65** / 0.0049 | **3.09** / 0.0116 |

## Scope & Limitations
- These models predict **expected post likes and comments** only from `user_followers` and `sponsored`.
- They do **not** predict views, reach, impressions, conversions, or ROI.
- Differences between `sponsored=1` and `sponsored=0` reflect statistical associations in the Zenodo sample (where sponsored accounts have higher median followers) and do **not** imply sponsorship causes engagement changes.

## Reproducing the Pipeline

Run from the project root (`/Users/himanshu/Desktop/spendwise-ai`):

```bash
python3 ml/src/inspect_data.py && python3 ml/src/preprocessing.py && python3 ml/src/train.py
```

Run a sample prediction:

```bash
python3 ml/src/predict.py --followers 25000 --sponsored 1
```
