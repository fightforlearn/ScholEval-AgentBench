# Agent 任务 Taxonomy V1

## 1. 文档目的

本文件定义 `ScholEval-AgentBench` 第一版的任务 taxonomy。

这里的任务不是裸模型题，而是学术评价 agent 在受控工具环境中的标准化任务。

## 2. 第一版总体原则

第一版 `v0` 只覆盖：

1. 单 Agent + 工具调用
2. 本地环境
3. 中文学术评价场景（论文、评审材料、研究产出）
4. 可稳定评分的任务

## 3. 一级任务

### 3.1 `paper_summarization`

定义：
agent 对论文或评审材料进行要点抽取与总结，形成可复用的结构化或半结构化摘要。

典型子任务：

1. 单评语要点总结
2. 多评语共性归纳
3. 研究画像摘要生成

### 3.2 `claim_evidence_extraction`

定义：
agent 从文本或结构化上下文中识别论点、证据、问题点或字段并提取出来。

典型子任务：

1. 评语问题点抽取
2. 成果字段抽取
3. 研究主题归类
4. 论点-证据对识别

### 3.3 `quality_dimension_scoring`

定义：
agent 按指定维度（如优点、问题、结论倾向、严谨性等）对论文或评审材料进行结构化评分输出。

典型子任务：

1. 评语转维度化 JSON（strengths / issues / outcome）
2. 评语结论倾向分类
3. 复合材料维度化输出（research_focus / strengths / main_risks）

### 3.4 `consistency_check`

定义：
agent 基于多段上下文或多来源材料完成复合判断，验证多评审/多次评议在判断对象、严重性、结论方向上的一致性。

典型子任务：

1. 复合材料事实问答
2. 多评审结论倾向一致性判断
3. 同稿多评审分歧识别（v1 起）

## 4. 工具使用维度

第一版任务虽然按内容划分，但统一要求 agent 在受控工具环境中执行。

默认工具维度：

1. `query_data`
   获取结构化或半结构化上下文
2. `retrieve_context`
   获取长文本相关片段
3. `submit_answer`
   提交最终答案

可选工具：

1. `format_json`
   用于强制结构化输出

## 5. 第一版暂不纳入的任务

以下内容暂不进入正式 `v0` 范围：

1. 多 Agent 协作
2. 开放互联网检索
3. 任意 shell 或任意代码执行
4. 任意 SQL 自由生成与执行
5. 多模态任务

原因：

1. 这些能力会显著增加 benchmark 环境复杂度。
2. 第一版先保证本地、受控、可复现。

## 6. 与后续版本的关系

### v1（双 agent 协作）

在当前 taxonomy 基础上增加：

1. `planning_and_handoff`
2. `cross_agent_consistency`

### v2（多 agent 协同）

进一步增加：

1. `multi_reviewer_aggregation`
2. `editor_agent_arbitration`
3. `multi_stage_evaluation_workflow`

## 7. 当前结论

第一版 benchmark 任务 taxonomy 的核心原则是：

**先测学术评价 agent 在本地环境里的可执行性和稳定性，再测更复杂的多专家协同与编辑仲裁能力。**

## 8. 与原 `LocalDB-AgentBench` 的对应关系

本 taxonomy pivot 自 2026-03 的早期 `LocalDB-AgentBench` 任务族。pivot 后的对应关系：

| 旧任务族（LocalDB v0） | 新任务族（ScholEval v0） |
|---|---|
| `extraction` | `claim_evidence_extraction` |
| `structured_output` | `quality_dimension_scoring` |
| `summarization` | `paper_summarization` |
| `compound_qa` | `consistency_check` |

任务能力本身（抽取 / 结构化 / 总结 / 复合判断）保持不变；命名改为学术评价原生术语，使任务定义与目标使用场景一致。
