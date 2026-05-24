# Peer Review Aligned Data

**Multi-source, multi-year peer review data with unified schema** · A data infrastructure module for ScholEval-AgentBench.

This module supplies aligned, structured peer-review data that can be consumed by ScholEval-AgentBench task families (currently `paper_summarization`, `claim_evidence_extraction`, `quality_dimension_scoring`, `consistency_check`) and by future evaluator-alignment benchmarks.

## Scope (current)

| Source | Years | Papers | Reviews | Language | Domain | Status |
|---|---|---|---|---|---|---|
| **ICLR (OpenReview)** | 2023, 2024, 2025, 2026 | ~42,000+ | ~130,000+ | English | ML | ✅ aligned, samples published |
| **eLife (Public Peer Review)** | TBD (planned) | TBD | TBD | English | Biomedical | ⏳ planned for v0.2 |
| **Chinese LIS journals** | TBD | TBD | TBD | Chinese | LIS | ⏳ planned (constraints: most Chinese journals do not publish reviews) |

## Why aligned

Across ICLR 2023-2026 the OpenReview review schema changed substantially:

| Year | Rating field | Dimensional fields | Text fields |
|---|---|---|---|
| 2023 | `recommendation` (string, 1-10 embedded) | `correctness` / `technical_novelty_and_significance` / `empirical_novelty_and_significance` (1-4) | `summary_of_the_paper` / `strength_and_weaknesses` / `clarity,_quality,_novelty_and_reproducibility` / `summary_of_the_review` |
| 2024 | `rating` (string, 1-10 embedded, wrapped `{"value": "8: accept..."}`) | `soundness` / `presentation` / `contribution` (string, 1-4) | `summary` / `strengths` / `weaknesses` / `questions` |
| 2025 | `rating` (numeric, 1-10) | `soundness` / `presentation` / `contribution` (numeric, 1-4) | same as 2024 |
| 2026 | same as 2025 | same | same |

Without alignment, any cross-year comparison hits four parallel data-engineering puzzles. This module solves it once.

## Unified schema (output JSONL)

Each line of the output `*.jsonl` is one paper:

```json
{
  "paper_id": "zyBJodMrn5",
  "year": 2024,
  "title": "...",
  "tier": "borderline",
  "n_reviews": 4,
  "reviews": [
    {
      "review_id": "...",
      "schema_version": "iclr_2024+",
      "ratings": {
        "overall_rating": 8.0,
        "soundness": 3.0,
        "presentation": 3.0,
        "contribution": 3.0,
        "confidence": 4.0,
        "correctness": null,
        "technical_novelty": null,
        "empirical_novelty": null
      },
      "text": {
        "summary": "...",
        "strengths": "...",
        "weaknesses": "...",
        "questions": "..."
      },
      "ethics_flag": "...",
      "code_of_conduct": "..."
    }
  ],
  "meta_decision": "Accept (poster)",
  "meta": {
    "decision": "Accept (poster)",
    "metareview": "...",
    "ac_higher_justification": "...",
    "ac_lower_justification": "...",
    "ac_additional_comments": null,
    "ac_reviewer_concerns": null,
    "ac_reviewer_scores": null,
    "ac_summary": null
  }
}
```

### Ratings field invariants

- `overall_rating` ∈ [1, 10]. For 2023, derived from `recommendation` field; for 2024+, from `rating` field.
- `soundness`, `presentation`, `contribution` ∈ [1, 4], **null for 2023** (not in 2023 schema).
- `confidence` ∈ [1, 5].
- `correctness`, `technical_novelty`, `empirical_novelty` ∈ [1, 4], **null for 2024+** (not in 2024+ schema).
- `schema_version` declares which subset of fields is populated.

### Tier labels

The source dataset partitions papers into `good` / `borderline` / `bad`. We preserve these tiers as `tier` field. (Note: these tier labels are upstream-defined, not strictly derived from current `meta_decision`.)

## Files

```
peer_review_aligned/
├── README.md                            # this file
├── schema/
│   └── iclr_unified_schema.md           # field-by-field schema spec
├── samples/                             # small public samples (≤ 500 papers per year, anonymized)
│   ├── iclr_2023_sample.jsonl
│   ├── iclr_2024_sample.jsonl
│   ├── iclr_2025_sample.jsonl
│   └── iclr_2026_sample.jsonl
├── scripts/
│   ├── extract_iclr_aligned.py          # alignment pipeline
│   └── README.md                        # how to reproduce
└── _full_local/                         # gitignored — full output of alignment pipeline (not in public repo)
    ├── iclr_2023_aligned.jsonl
    ├── iclr_2024_aligned.jsonl
    ├── iclr_2025_aligned.jsonl
    ├── iclr_2026_aligned.jsonl
    └── iclr_unified.jsonl
```

## How to reproduce the full dataset

1. Obtain ICLR 2023-2026 raw review JSON from OpenReview (or use the upstream peer-review dataset distribution).
2. Place them under a directory structured as `<BASE>/Data/ICLR/{year}/papers/{good,borderline,bad}_papers_reviews.json`.
3. Edit the `BASE` constant in `scripts/extract_iclr_aligned.py` to point to your directory.
4. Run `python3 scripts/extract_iclr_aligned.py`.

The full output JSONL totals ~1-2 GB across 4 years. It is intentionally **not committed** to this repo (file size + license). Only small samples are public.

## Data source and attribution

Source data: **OpenReview** (public ICLR peer review). OpenReview content is publicly accessible. This module re-distributes a structurally normalized subset for benchmark research purposes.

When using this aligned data in published work, cite:

1. OpenReview as data origin
2. The ICLR years referenced
3. ScholEval-AgentBench (this repo) for the alignment effort

## License

The alignment code (in `scripts/`) is MIT-licensed (same as the parent repo).

The aligned data samples are released under CC-BY 4.0 (Attribution required). Underlying review content remains under OpenReview's terms; this module's value-add is the schema unification.

## Privacy

ICLR peer reviews are public on OpenReview by design. Reviewer identities are not exposed by OpenReview during double-blind review; we preserve the OpenReview anonymized IDs only.

No author or reviewer real names are introduced by this alignment.

## Roadmap

- **v0.1** (current) · ICLR 2023-2026 aligned with 4 small samples in repo + full local pipeline
- **v0.2** · Add eLife public peer review data; align to same schema where possible
- **v0.3** · Add multi-LLM evaluation data (Qwen / Claude / Llama / Gemini / GPT reviewing the same ICLR papers) — useful for evaluator-alignment studies
- **v0.4** · Add ScholEval-AgentBench benchmark task definitions that consume this data
- **v0.5+** · Add Chinese LIS source where feasible (most Chinese journals do not publish reviews — this likely remains a gap)
