# Agent Benchmark Schema V0

## 1. 文档目的

本文件定义 `LocalDB-AgentBench` 第一版 benchmark 条目的标准 schema。

第一版的 schema 服务对象是：

1. 单 Agent + 工具调用
2. 本地模型驱动
3. 本地数据库任务

## 2. 条目级字段

每个 benchmark item 至少包含以下字段：

| 字段名 | 类型 | 含义 |
| --- | --- | --- |
| `task_id` | `string` | 任务唯一编号 |
| `version` | `string` | 条目版本号 |
| `task_family` | `string` | 一级任务类型 |
| `scenario` | `string` | 场景说明 |
| `instruction` | `string` | 用户目标或 agent 任务描述 |
| `available_tools` | `string[]` | 当前任务允许调用的工具 |
| `context` | `object` | 输入上下文，可含文本、表格片段、记录片段 |
| `expected_output` | `object|string|array` | 目标输出 |
| `scoring_spec` | `object` | 评分规则 |
| `privacy_status` | `string` | 脱敏状态 |
| `split` | `string` | `public_dev` 或 `private_test` |
| `notes` | `string` | 备注 |

## 3. 运行结果字段

每次 benchmark 运行建议记录以下结果字段：

| 字段名 | 类型 | 含义 |
| --- | --- | --- |
| `run_id` | `string` | 本次运行编号 |
| `model_name` | `string` | 本地模型名称 |
| `agent_setup` | `string` | agent scaffold 名称或版本 |
| `task_id` | `string` | 对应任务编号 |
| `final_answer` | `object|string|array` | 最终输出 |
| `tool_trace` | `array` | 工具调用轨迹 |
| `success` | `boolean` | 是否成功完成任务 |
| `score` | `object` | 分项得分 |
| `latency_ms` | `number` | 总耗时 |
| `tool_calls` | `number` | 工具调用次数 |
| `failure_tag` | `string` | 失败原因标签 |

## 4. `context` 建议结构

第一版推荐以下最小结构：

```json
{
  "context_type": "text_bundle",
  "records": [
    {
      "record_id": "ctx_001",
      "content": "脱敏后的评语或成果描述"
    }
  ]
}
```

如果是复合上下文，可扩展为：

```json
{
  "context_type": "compound_bundle",
  "sections": [
    {
      "section_type": "review",
      "content": "脱敏后的评语"
    },
    {
      "section_type": "publication",
      "content": "脱敏后的成果记录"
    }
  ]
}
```

## 5. `scoring_spec` 建议结构

第一版推荐采用：

```json
{
  "scoring_type": "schema_plus_content",
  "criteria": [
    "字段完整",
    "关键内容命中",
    "输出格式有效"
  ]
}
```

允许的 `scoring_type`：

1. `exact_match`
2. `semantic_match`
3. `rule_based`
4. `schema_plus_content`
5. `rubric_based`

## 6. 工具接口抽象

第一版工具集合固定为：

1. `query_data`
2. `retrieve_context`
3. `submit_answer`

可选：

1. `format_json`

工具调用轨迹建议最小记录：

```json
[
  {
    "tool_name": "retrieve_context",
    "tool_input": {"query": "提取主要问题"},
    "tool_output": "相关评语片段"
  }
]
```

## 7. 样本 split 约束

### `public_dev`

可公开：

1. 样例条目
2. 开发集
3. 示例答案

### `private_test`

不公开：

1. 核心测试答案
2. 可直接刷榜的高价值题目

## 8. 隐私要求

所有条目都必须满足：

1. 不含姓名
2. 不含学号
3. 不含学院
4. 不含年龄
5. 不通过字段组合回指具体个人

## 9. 当前结论

`Schema V0` 的目标不是追求复杂度，而是保证：

1. benchmark 条目可统一组织
2. 运行结果可统一记录
3. 后续从单 agent 扩展到多 agent 时不需要推翻当前结构
