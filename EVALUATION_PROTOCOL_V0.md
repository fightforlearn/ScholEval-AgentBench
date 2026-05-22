# Evaluation Protocol V0

## 1. 文档目的

本文件定义 `LocalDB-AgentBench` 第一版评测协议。

第一版协议的目标是：

1. 保证不同本地模型的 agent 结果可比较
2. 保证 benchmark 可以在本地环境稳定复现
3. 避免把开放环境噪声混入 benchmark 结果

## 2. 被测对象

第一版被测对象不是单独模型，而是：

`本地模型 + agent scaffold + 工具配置`

因此 leaderboard 的基本比较单元建议是：

`agent_setup`

例如：

1. `qwen-35b-a3b-4bit + localdb-agent-v0`
2. `qwen-27b-6bit + localdb-agent-v0`
3. `light-model + localdb-agent-v0`

## 3. 统一执行约束

第一版统一约束如下：

1. 本地运行，不依赖线上闭源 API 作为正式被测对象
2. 使用固定 prompt 模板
3. 使用固定工具集合
4. 使用固定输出约束
5. 同类任务使用同一评分规则

## 4. 工具集合

第一版正式工具集：

1. `query_data`
2. `retrieve_context`
3. `submit_answer`

可选工具：

1. `format_json`

默认不允许：

1. 任意外网访问
2. 任意 shell 操作
3. 任意 SQL 直接执行

## 5. 任务执行流程

每个任务按以下顺序执行：

1. 读取 benchmark item
2. 注入统一 system prompt
3. 提供当前任务允许工具
4. agent 多步调用工具
5. agent 提交最终答案
6. 执行评分
7. 记录结果和轨迹

## 6. 统一输出要求

第一版建议所有任务都要求：

1. 最终答案单独输出
2. 如果任务要求 JSON，则必须返回可解析 JSON
3. 中间 reasoning 不作为正式评分内容

## 7. 评分维度

第一版统一记录以下 4 个维度：

1. `task_success`
   是否完成任务
2. `answer_quality`
   内容正确性
3. `efficiency`
   耗时与工具调用效率
4. `stability`
   重复执行一致性

## 8. 各类任务默认评分规则

### `extraction`

1. 字段级准确率
2. 关键点覆盖率

### `structured_output`

1. schema 是否有效
2. 字段是否完整
3. 字段内容是否正确

### `summarization`

1. rubric 覆盖度
2. 是否遗漏关键问题

### `compound_qa`

1. 关键事实是否命中
2. 最终结论是否正确

## 9. 失败标签建议

第一版建议统一失败标签：

1. `tool_error`
2. `format_error`
3. `missing_key_fact`
4. `hallucinated_fact`
5. `incomplete_answer`
6. `timeout`

## 10. 第一版结果输出建议

每轮评测至少输出：

1. 每个任务的单条结果
2. 每类任务平均分
3. 总体成功率
4. 平均工具调用次数
5. 平均耗时
6. 失败标签分布

## 11. 与后续版本的兼容

### v1 双 Agent

在当前协议基础上增加：

1. 子任务拆解记录
2. agent 间消息记录
3. 交接错误标签

### v2 多 Agent

继续增加：

1. 协作链路评分
2. 多阶段一致性评分

## 12. 当前结论

`Protocol V0` 的核心不是做最强 agent，而是先做：

1. 可重复
2. 可比较
3. 可公开说明
4. 可扩展到协作 agent
