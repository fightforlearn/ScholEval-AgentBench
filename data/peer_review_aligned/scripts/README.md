# Alignment Scripts

Two scripts that together produce the aligned peer-review data:

| Script | Input | Output |
|---|---|---|
| `extract_iclr_aligned.py` | Raw ICLR JSON per year (under `BASE` path; see script header) | `_full_local/iclr_{year}_aligned.jsonl` (4 files) + `_full_local/iclr_unified.jsonl` (combined) |
| `build_samples.py` | Outputs of `extract_iclr_aligned.py` | `samples/iclr_{year}_sample.jsonl` (4 files, 150 papers each, stratified by tier) + `samples/manifest.json` |

## Reproduce

```bash
# 1. Edit BASE in extract_iclr_aligned.py to point to your local ICLR raw data
python3 scripts/extract_iclr_aligned.py

# 2. Build small samples for repo
python3 scripts/build_samples.py
```

The full output ( `_full_local/`) is gitignored — too large for the repo. Only `samples/` is committed.

## Expected output sizes (as of 2026-05-24 run)

| File | Size | Papers |
|---|---|---|
| `_full_local/iclr_2023_aligned.jsonl` | ~50 MB | 3,792 |
| `_full_local/iclr_2024_aligned.jsonl` | ~95 MB | 7,262 |
| `_full_local/iclr_2025_aligned.jsonl` | ~169 MB | 11,520 |
| `_full_local/iclr_2026_aligned.jsonl` | ~256 MB | 19,474 |
| `_full_local/iclr_unified.jsonl` | ~570 MB | 42,048 |
| `samples/iclr_*_sample.jsonl` (×4) | ~8 MB total | 600 |

## Extension points

When adding a new source (e.g., eLife in v0.2), follow the same pattern:

1. Probe schema in source data
2. Write per-source parsing function mapping to unified schema (see `parse_review_2023()` and `parse_review_2024plus()` as templates)
3. Add to `_full_local/` and `samples/`
4. Update `../schema/` if the unified schema needs new fields
