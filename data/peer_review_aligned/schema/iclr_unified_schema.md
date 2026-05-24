# ICLR Unified Schema

Field-by-field specification of the aligned ICLR peer-review JSONL output (`iclr_{year}_aligned.jsonl` and `iclr_unified.jsonl`).

## Paper-level fields

| Field | Type | Description |
|---|---|---|
| `paper_id` | string | OpenReview forum ID, e.g. `"zyBJodMrn5"` |
| `year` | int | ICLR year (2023 / 2024 / 2025 / 2026) |
| `title` | string | Paper title |
| `tier` | string | Upstream-defined tier: `"good"` / `"borderline"` / `"bad"` |
| `n_reviews` | int | Number of reviews with extractable rating |
| `reviews` | list | List of review objects (see below) |
| `meta_decision` | string \| null | Acceptance decision text, e.g. `"Accept (poster)"` / `"Reject"` |
| `meta` | object | Meta-review object (see below) |

## Review object

| Field | Type | Description |
|---|---|---|
| `review_id` | string | OpenReview reply ID |
| `schema_version` | string | `"iclr_2023"` or `"iclr_2024+"` |
| `ratings` | object | Numerical scores (see below) |
| `text` | object | Free-text review components (see below) |
| `ethics_flag` | string \| null | Reviewer's ethics flag |
| `code_of_conduct` | string \| null | Present from 2024+ only |

### Ratings object — invariants per schema_version

#### `iclr_2023`

| Field | Range | Notes |
|---|---|---|
| `overall_rating` | 1-10 (float) | Derived from `recommendation` field (e.g., `"3: reject..."` → 3.0) |
| `confidence` | 1-5 | From `confidence` field (extract integer prefix) |
| `correctness` | 1-4 | 2023-specific |
| `technical_novelty` | 1-4 | 2023-specific |
| `empirical_novelty` | 1-4 | 2023-specific |
| `soundness` | null | Not in 2023 schema |
| `presentation` | null | Not in 2023 schema |
| `contribution` | null | Not in 2023 schema |

#### `iclr_2024+` (2024 / 2025 / 2026)

| Field | Range | Notes |
|---|---|---|
| `overall_rating` | 1-10 | From `rating` field (2024 = string with prefix; 2025/2026 = numeric) |
| `soundness` | 1-4 | |
| `presentation` | 1-4 | |
| `contribution` | 1-4 | |
| `confidence` | 1-5 | |
| `correctness` | null | Not in 2024+ schema |
| `technical_novelty` | null | Not in 2024+ schema |
| `empirical_novelty` | null | Not in 2024+ schema |

### Text object — keys by schema_version

#### `iclr_2023`

- `summary` (mapped from `summary_of_the_paper`)
- `strengths_weaknesses` (mapped from `strength_and_weaknesses`)
- `clarity_quality_novelty_reproducibility` (mapped from same)
- `summary_of_review` (mapped from `summary_of_the_review`)

#### `iclr_2024+`

- `summary`
- `strengths`
- `weaknesses`
- `questions`

## Meta object

| Field | Type | Description |
|---|---|---|
| `decision` | string \| null | Acceptance decision text (same as `meta_decision` at paper level) |
| `metareview` | string \| null | Area Chair's meta-review text |
| `ac_higher_justification` | string \| null | 2024-only: AC's justification for not giving higher score |
| `ac_lower_justification` | string \| null | 2024-only: AC's justification for not giving lower score |
| `ac_additional_comments` | string \| null | 2025-only: additional comments on reviewer discussion |
| `ac_reviewer_concerns` | string \| null | 2026-only: reviewer concerns summary by AC |
| `ac_reviewer_scores` | string \| null | 2026-only: AC's summary of reviewer scores |
| `ac_summary` | string \| null | 2026-only: AC's paper summary |

## Notes for downstream use

1. **Cross-year comparison of dimensional ratings is partially nonsensical**: 2023 has `correctness / technical_novelty / empirical_novelty` (different concepts) while 2024+ has `soundness / presentation / contribution`. Comparing these dimensions across the 2023/2024 boundary requires careful caveats.

2. **`overall_rating` is the only fully cross-year comparable rating**, although the 1-10 scale's semantic meaning of integer values may have drifted year-to-year (this is itself a research question).

3. **`confidence` is on 1-5 scale across all 4 years**, but in 2023 the value is embedded in a long string ("4: You are confident in your assessment, but not absolutely certain..."), while in 2024+ it may be `{"value": 4}` (2025/2026) or `{"value": "4: ..."}` (2024). The extractor handles all three forms.

4. **`flag_for_ethics_review`** is stored as the raw value (often `"No ethics review needed."` or `["No ethics review needed."]`). It is not normalized.

5. **`tier`** is upstream-defined and may not perfectly match `meta_decision`. Use both for downstream tasks.

6. The text content of reviews preserves OpenReview's original formatting, including markdown (`**bold**`, lists, etc.).
