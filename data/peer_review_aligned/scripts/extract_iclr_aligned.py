#!/usr/bin/env python3
"""
ICLR 2023-2026 同行评议数据 schema 对齐脚本

输入：
  /Users/xingyue/project/doctor/data/external/peer_review/Data/ICLR/{year}/papers/{good,borderline,bad}_papers_reviews.json

输出：
  --out/iclr_{year}_aligned.jsonl  · 每行一篇 paper 的统一 schema
  --out/iclr_unified.jsonl          · 全部 4 年合并

统一 schema：见同目录 README.md。

跨年差异处理：
  - 2023：recommendation → overall_rating（提取 "3: reject..." 前缀的数字）
  - 2024：scores wrapped in {"value": "3 good"} 字符串，提取首数字
  - 2025/2026：scores wrapped in {"value": 3} numeric，直接用
  - 2023 没有 soundness/presentation/contribution；2024+ 没有 correctness/technical_novelty
"""

import json
import re
import sys
from pathlib import Path
from collections import Counter

BASE = Path("/Users/xingyue/project/doctor/data/external/peer_review/Data/ICLR")
SUBMIT_OUT = Path("/Users/xingyue/project/ScholEval-AgentBench/data/peer_review_aligned")


def first_int(s):
    """从 '3: reject, not good enough' 提取 3"""
    if s is None: return None
    if isinstance(s, (int, float)): return float(s)
    m = re.match(r'\s*(\d+(?:\.\d+)?)', str(s))
    return float(m.group(1)) if m else None


def extract_value(field):
    """处理 {'value': X} 或直接 X"""
    if isinstance(field, dict) and 'value' in field:
        return field['value']
    return field


def extract_text(field):
    """提取文本字段"""
    v = extract_value(field)
    if isinstance(v, list):
        return " | ".join(str(x) for x in v)
    return str(v) if v is not None else None


def is_review(reply):
    """判断 reply 是否是 review（含评分）"""
    c = reply.get('content', {})
    if not isinstance(c, dict): return False
    if 'rating' in c: return True
    if 'recommendation' in c and ('summary_of_the_paper' in c or 'summary_of_the_review' in c): return True
    return False


def is_metareview_or_decision(reply):
    c = reply.get('content', {})
    if not isinstance(c, dict): return False
    return 'decision' in c or 'metareview' in c


def parse_review_2023(reply):
    c = reply.get('content', {})
    return {
        'review_id': reply.get('id'),
        'schema_version': 'iclr_2023',
        'ratings': {
            'overall_rating': first_int(extract_value(c.get('recommendation'))),
            'confidence': first_int(extract_value(c.get('confidence'))),
            'correctness': first_int(extract_value(c.get('correctness'))),
            'technical_novelty': first_int(extract_value(c.get('technical_novelty_and_significance'))),
            'empirical_novelty': first_int(extract_value(c.get('empirical_novelty_and_significance'))),
            'soundness': None,
            'presentation': None,
            'contribution': None,
        },
        'text': {
            'summary': extract_text(c.get('summary_of_the_paper')),
            'strengths_weaknesses': extract_text(c.get('strength_and_weaknesses')),
            'clarity_quality_novelty_reproducibility': extract_text(c.get('clarity,_quality,_novelty_and_reproducibility')),
            'summary_of_review': extract_text(c.get('summary_of_the_review')),
        },
        'ethics_flag': extract_text(c.get('flag_for_ethics_review')),
    }


def parse_review_2024plus(reply):
    c = reply.get('content', {})
    return {
        'review_id': reply.get('id'),
        'schema_version': 'iclr_2024+',
        'ratings': {
            'overall_rating': first_int(extract_value(c.get('rating'))),
            'soundness': first_int(extract_value(c.get('soundness'))),
            'presentation': first_int(extract_value(c.get('presentation'))),
            'contribution': first_int(extract_value(c.get('contribution'))),
            'confidence': first_int(extract_value(c.get('confidence'))),
            'correctness': None,
            'technical_novelty': None,
            'empirical_novelty': None,
        },
        'text': {
            'summary': extract_text(c.get('summary')),
            'strengths': extract_text(c.get('strengths')),
            'weaknesses': extract_text(c.get('weaknesses')),
            'questions': extract_text(c.get('questions')),
        },
        'ethics_flag': extract_text(c.get('flag_for_ethics_review')),
        'code_of_conduct': extract_text(c.get('code_of_conduct')),
    }


def parse_review(reply, year):
    if year == 2023:
        return parse_review_2023(reply)
    return parse_review_2024plus(reply)


def parse_meta(reply):
    c = reply.get('content', {})
    return {
        'decision': extract_text(c.get('decision')),
        'metareview': extract_text(c.get('metareview') or c.get('comment')),
        'ac_higher_justification': extract_text(c.get('justification_for_why_not_higher_score')),
        'ac_lower_justification': extract_text(c.get('justification_for_why_not_lower_score')),
        'ac_additional_comments': extract_text(c.get('additional_comments_on_reviewer_discussion')),
        'ac_reviewer_concerns': extract_text(c.get('reviewer_concerns')),
        'ac_reviewer_scores': extract_text(c.get('reviewer_scores')),
        'ac_summary': extract_text(c.get('summary')),
    }


def process_paper(paper, year, tier):
    pid = paper.get('paper_id')
    title = paper.get('title')
    reviews = []
    meta = None
    for rep in paper.get('all_replies', []):
        if is_review(rep):
            reviews.append(parse_review(rep, year))
        elif is_metareview_or_decision(rep):
            m = parse_meta(rep)
            if meta is None:
                meta = m
            else:
                # merge if multiple meta-related
                for k, v in m.items():
                    if v and not meta.get(k):
                        meta[k] = v
    return {
        'paper_id': pid,
        'year': year,
        'title': title,
        'tier': tier,
        'n_reviews': len(reviews),
        'reviews': reviews,
        'meta_decision': (meta or {}).get('decision'),
        'meta': meta,
    }


def process_year(year, out_dir):
    yroot = BASE / str(year) / "papers"
    rows = []
    stats = Counter()
    for tier_file in ('good', 'borderline', 'bad'):
        fp = yroot / f"{tier_file}_papers_reviews.json"
        if not fp.exists():
            print(f"  [skip] {fp.name}")
            continue
        print(f"  loading {fp.name} ({fp.stat().st_size // (1024*1024)} MB)...", flush=True)
        with open(fp) as f:
            data = json.load(f)
        for paper in data:
            row = process_paper(paper, year, tier_file)
            if row['n_reviews'] > 0:
                rows.append(row)
                stats[tier_file] += 1
    out_path = out_dir / f"iclr_{year}_aligned.jsonl"
    with open(out_path, 'w', encoding='utf-8') as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
    print(f"  → {out_path} | papers={len(rows)} | tiers={dict(stats)}")
    return rows, stats


def main():
    out_dir = SUBMIT_OUT / "_full_local"
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"output dir: {out_dir}")
    all_rows = []
    for y in [2023, 2024, 2025, 2026]:
        print(f"\n========== {y} ==========")
        rows, _ = process_year(y, out_dir)
        all_rows.extend(rows)
    unified = out_dir / "iclr_unified.jsonl"
    with open(unified, 'w', encoding='utf-8') as f:
        for r in all_rows:
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
    print(f"\n✓ unified → {unified} ({len(all_rows)} papers total)")
    # quick stats
    by_year = Counter(r['year'] for r in all_rows)
    n_reviews = sum(r['n_reviews'] for r in all_rows)
    print(f"  by year: {dict(by_year)}")
    print(f"  total reviews: {n_reviews}")
    return all_rows


if __name__ == '__main__':
    main()
