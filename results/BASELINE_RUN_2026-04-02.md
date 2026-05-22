# Baseline Run 2026-04-02

## 1. 运行范围

本次运行使用：

1. `localdb-agent-v0`
2. 公开样例集 `data/public_dev/tasks.sample.jsonl`
3. 三个本地模型：
   - `qwen3.5-27b@4bit`
   - `qwen3.5-27b@6bit`
   - `qwen3.5-35b-a3b@4bit`
4. 当前公开样例数：`8`

## 2. 总体结果

| model | tasks_run | success_rate | avg_answer_quality | avg_tool_calls | avg_latency_ms |
| --- | --- | --- | --- | --- | --- |
| `qwen3.5-27b@4bit` | 8 | 0.75 | 0.7375 | 1.25 | 17660.875 |
| `qwen3.5-27b@6bit` | 8 | 0.75 | 0.7309 | 1.125 | 19167.125 |
| `qwen3.5-35b-a3b@4bit` | 8 | 0.75 | 0.7500 | 1.25 | 11565.875 |

## 3. 当前观察

### 3.1 已经验证通过的部分

1. benchmark runner 已经可以稳定读取公开样例并调用本地 LM Studio API。
2. 三个本地模型都能跑完整个 8 条公开样例集。
3. 抽取、结构化输出、复合问答三类任务都已经稳定拉起来。
4. 经过 prompt 调整后，三个模型都会在全部任务中实际使用工具。

### 3.2 当前暴露的问题

1. agent scaffold 仍偏简单，但至少已经能稳定诱导工具使用。
2. `structured_output` 已经从“接近正确”进入“当前样例可通过”的状态。
3. `summarization` 仍然偏严，是当前唯一明显短板。
4. `format_json` 工具已经从纯占位变成最小 schema 工具，但还不够强。

### 3.3 失败标签

主要失败标签为：

1. `hallucinated_fact`

这说明当前阶段的主要问题不在本地 API，而在：

1. 总结类任务的 rubric 设计
2. agent scaffold 的工具使用质量
3. benchmark 条目对高层归纳表达的容忍度

## 4. 模型差异

### `qwen3.5-27b@4bit`

1. 当前平均工具调用数最高，agent 行为最积极。
2. 在 8 条样例上成功率达到 0.75。
3. 是一个稳定的中档 baseline。

### `qwen3.5-27b@6bit`

1. 行为整体与 27B 4bit 接近。
2. 当前结果没有明显优于 27B 4bit。
3. 说明这一版 benchmark 下，量化规格差异还没有被明显拉开。

### `qwen3.5-35b-a3b@4bit`

1. 延迟最低，整体质量分最高。
2. 抽取、结构化输出、复合问答都稳定通过。
3. 当前是这版 benchmark 上最强的 baseline。

## 5. 当前结论

这轮 baseline 的价值不在于“分数已经很好”，而在于已经验证了：

1. `LocalDB-AgentBench v0` 的最小 runner 可运行
2. 本地模型可作为 benchmark 的正式被测对象
3. 现在的 benchmark 已经具备“初级可上线原型”的条件
4. 这一版已经不再只是 demo，而是一个可复现、可比较的初级 benchmark
5. 下一阶段应该优先修复总结类任务，而不是再大幅调整其他模块

## 6. 下一步建议

优先级建议如下：

1. 单独加强 `summarization` 的 rubric 和样例设计
2. 将公开样例从 8 条继续扩到 12 条左右
3. 整理 GitHub 初版展示内容
4. 视需要增加一个更轻量或更强模型做第四个对照

结果原始文件：

1. `results/runs/2026-04-02T10-50-37-742Z-qwen3.5-27b_4bit.json`
2. `results/runs/2026-04-02T10-50-37-742Z-qwen3.5-27b_6bit.json`
3. `results/runs/2026-04-02T10-50-37-742Z-qwen3.5-35b-a3b_4bit.json`
