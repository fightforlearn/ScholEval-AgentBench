#!/usr/bin/env python3
"""
从对齐后的 4 年完整 JSONL 中按 tier 分层抽样，输出小样本到 samples/ 供公开 repo
每年 150 篇（50 good + 50 borderline + 50 bad），4 年共 600 篇
"""
import json
import random
from pathlib import Path
from collections import defaultdict

SRC = Path("/Users/xingyue/project/ScholEval-AgentBench/data/peer_review_aligned/_full_local")
DST = Path("/Users/xingyue/project/ScholEval-AgentBench/data/peer_review_aligned/samples")
DST.mkdir(exist_ok=True)

PER_TIER = 50

random.seed(42)

manifest = {'samples': []}
total_bytes = 0
for y in [2023, 2024, 2025, 2026]:
    src = SRC / f"iclr_{y}_aligned.jsonl"
    rows_by_tier = defaultdict(list)
    with open(src) as f:
        for line in f:
            r = json.loads(line)
            rows_by_tier[r['tier']].append(r)
    sample = []
    for tier in ('good', 'borderline', 'bad'):
        rows = rows_by_tier.get(tier, [])
        random.shuffle(rows)
        sample.extend(rows[:PER_TIER])
    out = DST / f"iclr_{y}_sample.jsonl"
    with open(out, 'w', encoding='utf-8') as f:
        for r in sample:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
    sz = out.stat().st_size
    total_bytes += sz
    manifest['samples'].append({
        'year': y,
        'file': out.name,
        'papers': len(sample),
        'size_kb': sz // 1024,
        'by_tier': {tier: min(PER_TIER, len(rows_by_tier.get(tier, []))) for tier in ('good', 'borderline', 'bad')},
    })
    print(f"  {y}: {len(sample)} papers → {out.name} ({sz//1024} KB)")

with open(DST / 'manifest.json', 'w', encoding='utf-8') as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
print(f"\n✓ total samples: {sum(s['papers'] for s in manifest['samples'])} papers, {total_bytes//1024} KB")
