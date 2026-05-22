# Baseline Results Template

## 1. 运行说明

本文件用于记录 `LocalDB-AgentBench v0` 的第一轮 baseline 结果。

被测对象统一记为：

`本地模型 + agent scaffold + 工具配置`

## 2. 运行配置

| 字段 | 内容 |
| --- | --- |
| `run_id` | |
| `date` | |
| `benchmark_version` | `v0` |
| `agent_setup` | |
| `model_name` | |
| `quantization` | |
| `toolset` | `query_data, retrieve_context, submit_answer` |
| `task_split` | `public_dev` |

## 3. 总体结果

| 指标 | 数值 |
| --- | --- |
| `overall_success_rate` | |
| `avg_answer_quality` | |
| `avg_tool_calls` | |
| `avg_latency_ms` | |
| `format_error_rate` | |

## 4. 分任务结果

| task_family | success_rate | quality_score | avg_tool_calls | avg_latency_ms | notes |
| --- | --- | --- | --- | --- | --- |
| extraction | | | | | |
| structured_output | | | | | |
| summarization | | | | | |
| compound_qa | | | | | |

## 5. 失败模式统计

| failure_tag | count | notes |
| --- | --- | --- |
| tool_error | | |
| format_error | | |
| missing_key_fact | | |
| hallucinated_fact | | |
| incomplete_answer | | |
| timeout | | |

## 6. 定性观察

1. 哪类任务最稳定：
2. 哪类任务最容易失败：
3. 工具调用的主要问题：
4. 是否适合继续进入 `v1` 双 Agent 实验：
