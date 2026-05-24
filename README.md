# ScholEval-AgentBench

**中文学术评价场景下的本地大模型 Agent 评测基准**
*A benchmark for locally-run LLM agents on Chinese scholarly evaluation tasks.*

---

## 项目定位

ScholEval-AgentBench 不是通用 agent 榜单，也不是模型聊天能力测试。

它是面向**学术评价**这一具体科研治理场景的 agent 评测基准——评估本地大模型驱动的 agent 是否能在论文与评审材料上完成稳定、可比较、可复现的评价相关任务。

第一版 `v0` 聚焦：

1. 单 Agent + 工具调用
2. 中文学术评价任务（论文要点、评审意见、研究产出综合判断）
3. 受控、可重复的本地评测协议
4. 严格脱敏的公开样例

## 为什么做这个 benchmark

随着大语言模型快速进入学术评价场景（同行评议辅助、论文要点抽取、研究画像生成等），出现了一个明显空白：

1. 通用 agent benchmark 不覆盖学术评价的具体任务结构
2. 现有学术 NLP 任务多为单点（如摘要、分类），缺少 agent 视角下的"读取-判断-输出"完整流程
3. **中文**学术评价场景几乎没有标准化的 agent 评测协议

ScholEval-AgentBench 的目的就是填这个空：用一组明确的任务族 + 评测协议 + 隐私约束，使不同模型在中文学术评价 agent 任务上的表现可被直接比较。

## v0 测什么

第一版任务族：

1. `paper_summarization` — 论文与评审材料的要点抽取与总结
2. `claim_evidence_extraction` — 论点、证据、字段抽取
3. `quality_dimension_scoring` — 多维度质量评分与结构化输出
4. `consistency_check` — 多评审/多次评议的一致性与综合判断

每个任务族的样例条目见 [BENCHMARK_ITEM_PROTOTYPES_V0.md](./BENCHMARK_ITEM_PROTOTYPES_V0.md) 与 [data/public_dev/tasks.sample.jsonl](./data/public_dev/tasks.sample.jsonl)。

## 路线图

### v0（当前）— 单 agent + 工具调用

目标：

1. 4 个任务族各有 ≥ 2 条公开样例
2. 至少 3 个本地模型的 baseline 结果
3. 评测协议固定 + 评分规则可复用
4. GitHub 公开发布

### v1 — 双 agent 协作

`planner` + `worker` 分工，验证多 agent 在学术评价场景的可行性。

### v2 — 多 agent 协同

`planner` / `extractor` / `verifier` / `summarizer` / `aggregator`，对应同行评议中的多专家结构。

## 当前仓库内容

### 方法与路线

1. [RESEARCH_BASED_ROADMAP.md](./RESEARCH_BASED_ROADMAP.md)
2. [BENCHMARK_RESEARCH_NOTES.md](./BENCHMARK_RESEARCH_NOTES.md)
3. [PROJECT_WORKLOG.md](./PROJECT_WORKLOG.md)

### 任务设计

1. [AGENT_TASK_TAXONOMY_V1.md](./AGENT_TASK_TAXONOMY_V1.md)
2. [BENCHMARK_ITEM_PROTOTYPES_V0.md](./BENCHMARK_ITEM_PROTOTYPES_V0.md)
3. [TASK_CANDIDATES_V1.md](./TASK_CANDIDATES_V1.md)

### Benchmark 结构

1. [AGENT_BENCHMARK_SCHEMA_V0.md](./AGENT_BENCHMARK_SCHEMA_V0.md)
2. [EVALUATION_PROTOCOL_V0.md](./EVALUATION_PROTOCOL_V0.md)
3. [GITHUB_RELEASE_PLAN.md](./GITHUB_RELEASE_PLAN.md)

### 数据盘点

1. [DATA_INVENTORY_TEMPLATE.md](./DATA_INVENTORY_TEMPLATE.md)
2. [DATA_INVENTORY_V0.md](./DATA_INVENTORY_V0.md)
3. [DATA_INVENTORY_EXECUTION_PLAN.md](./DATA_INVENTORY_EXECUTION_PLAN.md)

### 隐私与展示

1. [PRIVACY_GUARDRAILS.md](./PRIVACY_GUARDRAILS.md)
2. [benchmark_project_overview.html](./benchmark_project_overview.html)
3. [benchmark_status_dashboard.html](./benchmark_status_dashboard.html)

### 样例与结果

1. [data/public_dev/tasks.sample.jsonl](./data/public_dev/tasks.sample.jsonl)
2. [results/BASELINE_TEMPLATE.md](./results/BASELINE_TEMPLATE.md)
3. [results/BASELINE_RUN_2026-04-02.md](./results/BASELINE_RUN_2026-04-02.md)
4. [runner/localdb_agent_runner.mjs](./runner/localdb_agent_runner.mjs)

## 数据策略

第一版数据采用混合策略：

1. **改写为主**：基于私有研究材料中可脱敏的内容做改写
2. **公开素材重构**：用开放学术语料补覆盖面
3. **人工构造**：补边角任务

原始私有数据不直接公开，不直接作为 benchmark 条目。

## 隐私约束

以下信息**严禁**进入 benchmark 条目和公开材料：

1. 姓名 / 学号 / 学院 / 年龄
2. 通过研究方向 + 成果标题 + 时间组合可回指到具体个人的细节

详见 [PRIVACY_GUARDRAILS.md](./PRIVACY_GUARDRAILS.md)。

## 第一版 GitHub 发布范围

第一版建议公开：

1. 项目方法说明
2. 任务 taxonomy
3. benchmark schema 与评测协议
4. 少量公开开发集样例
5. baseline 结果模板与初轮结果

第一版不公开：

1. 原始私有数据
2. 可回指个人的信息
3. 私有测试集答案

## 最小运行方式

在本机 LM Studio OpenAI 兼容接口可用时：

```bash
node runner/localdb_agent_runner.mjs
```

> 注：runner 脚本沿用历史文件名（`localdb_agent_runner.mjs`），不影响功能；下一个小版本中将重命名为 `scholeval_agent_runner.mjs`。

自定义模型：

```bash
node runner/localdb_agent_runner.mjs --models qwen3.5-27b@4bit,qwen3.5-35b-a3b@4bit
```

结果默认输出到：

```text
results/runs/
```

## v0 当前状态

- ✅ 项目叙事统一（pivot 自原 `LocalDB-AgentBench`，2026-05-06）
- ✅ benchmark schema 固定
- ✅ 评测协议固定
- ✅ 4 个任务族重命名为学术评价原生术语
- ✅ **新增 `data/peer_review_aligned/` 数据模块（2026-05-24）**：ICLR 2023-2026 共 42,048 篇论文 / 164,970 条评议的跨年 schema 对齐，含 600 篇公开样例 + 完整 alignment pipeline 脚本（详见 [data/peer_review_aligned/README.md](./data/peer_review_aligned/README.md)）
- ⏳ 公开样例从 8 条扩到 12-15 条（进行中）
- ⏳ 三模型 baseline 第二轮（4/2 已有第一轮，更新中）
- ⏳ GitHub 公开发布（v0 准备就绪后）

## 数据模块（v0.1 新增）

`data/peer_review_aligned/` 是为支撑 ScholEval-AgentBench 各任务族（包括 v1+ 计划中的多 agent 协同与 evaluator-alignment 测试）而建的多源、多年同行评议数据基础设施。

| 源 | 状态 |
|---|---|
| ICLR 2023-2026 (OpenReview) | ✅ 4 年共 42,048 篇论文已 schema 对齐 |
| eLife public peer review | ⏳ 计划 v0.2 |
| 中文 LIS 期刊 | ⏳ 计划（多数中文刊不公开评议，可能持续缺口） |

详见 [data/peer_review_aligned/README.md](./data/peer_review_aligned/README.md)。

## 引用与联系

作者：邢玥（Yue Xing）
单位：北京大学信息管理系
GitHub：<https://github.com/xingyue-pku>

如使用本 benchmark，请引用本仓库。

---

## English summary

**ScholEval-AgentBench** is a benchmark for evaluating locally-run LLM agents on Chinese scholarly evaluation tasks. v0 focuses on single-agent + tool use, covering four task families: `paper_summarization`, `claim_evidence_extraction`, `quality_dimension_scoring`, and `consistency_check`. All public dev samples are de-identified. The project is part of ongoing PhD research on peer-review mechanism modeling at Peking University, Department of Information Management.
