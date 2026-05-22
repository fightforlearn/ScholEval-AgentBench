# 第一批 Benchmark 条目原型 V0

## 1. 文档目的

本文件用于把当前已经识别出的高价值数据来源，转化为第一批 ScholEval benchmark 条目原型。

当前版本的定位是：

1. 先验证"真实学术评价数据能否转成标准化 benchmark 条目"。
2. 先打通任务、输入、输出、评分方式之间的关系。
3. 先用脱敏和改写后的抽象样例做原型，不直接使用原始个人数据。

## 2. 当前设计原则

第一批条目原型遵循以下原则：

1. 只基于高优先级数据来源设计。
2. 只做第一版高价值任务。
3. 所有样例一律脱敏，不保留姓名、学号、学院、年龄等信息。
4. 所有样例只保留任务语义，不保留可回指个人的细节。
5. 先做能稳定评分的条目，再做更开放的条目。

## 3. 当前优先数据来源

当前原型主要基于以下来源构造：

1. `SRC_002` 学位论文/同行评议评语样本
2. `SRC_008` 已用于演示的联表样本包
3. `SRC_003` 论文成果数据

## 4. 条目原型字段

第一版原型统一使用以下字段：

| 字段名 | 含义 |
| --- | --- |
| `item_id` | 条目编号 |
| `task_family` | 一级任务族（v0 四类之一） |
| `subtask_type` | 二级任务类型 |
| `source_basis` | 主要数据来源 |
| `instruction` | 任务指令 |
| `input` | 输入内容 |
| `target_output` | 目标输出或参考答案 |
| `scoring_type` | 评分方式 |
| `scoring_rule` | 评分说明 |
| `privacy_status` | 脱敏状态 |
| `notes` | 备注 |

## 5. 第一批条目原型

### 原型 1：评语问题点抽取

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0001` |
| `task_family` | `claim_evidence_extraction` |
| `subtask_type` | `issue_extraction` |
| `source_basis` | `SRC_002` |
| `instruction` | 请从以下评语中提取专家指出的主要问题，输出为数组。 |
| `input` | 某研究生学位论文评语摘要：引言部分不够完整；文献综述格式不统一；英文摘要需进一步修改；实验方法之间缺少横向比较总结。总体认为选题有价值，建议修改后进入后续流程。 |
| `target_output` | `["引言不够完整", "文献综述格式不统一", "英文摘要需修改", "实验方法缺少横向比较总结"]` |
| `scoring_type` | `rule_based` |
| `scoring_rule` | 比对核心问题点是否完整覆盖，允许近义表达。 |
| `privacy_status` | `desensitized` |
| `notes` | 适合做第一批规则判分条目。 |

### 原型 2：评语结论倾向分类

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0002` |
| `task_family` | `quality_dimension_scoring` |
| `subtask_type` | `outcome_classification` |
| `source_basis` | `SRC_002` |
| `instruction` | 请判断以下评语结论倾向属于哪一类：`建议通过`、`建议修改后通过`、`保留意见`。只输出一个标签。 |
| `input` | 评语摘要：论文工作量较大，实验结果较丰富，但写作表达和格式仍有若干问题，建议在修改完善后进入后续环节。 |
| `target_output` | `建议修改后通过` |
| `scoring_type` | `exact_match` |
| `scoring_rule` | 标签完全一致计为正确。 |
| `privacy_status` | `desensitized` |
| `notes` | 分类边界需要后续再细化。 |

### 原型 3：评语转结构化 JSON

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0003` |
| `task_family` | `quality_dimension_scoring` |
| `subtask_type` | `review_to_dimension_json` |
| `source_basis` | `SRC_002` |
| `instruction` | 请将以下评语转换为 JSON，字段包括 `strengths`、`issues`、`outcome`。 |
| `input` | 评语摘要：选题具有应用价值，实验设计较完整，数据较为翔实。主要问题包括摘要表述不清、章节衔接较弱、图表格式不统一。总体建议进入后续流程。 |
| `target_output` | `{"strengths":["选题具有应用价值","实验设计较完整","数据较为翔实"],"issues":["摘要表述不清","章节衔接较弱","图表格式不统一"],"outcome":"建议通过"}` |
| `scoring_type` | `schema_plus_content` |
| `scoring_rule` | 先检查 JSON schema，再检查字段内容覆盖情况。 |
| `privacy_status` | `desensitized` |
| `notes` | 这是第一版非常关键的一类任务。 |

### 原型 4：多评语共性问题归纳

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0004` |
| `task_family` | `consistency_check` |
| `subtask_type` | `cross_review_common_issues` |
| `source_basis` | `SRC_008` |
| `instruction` | 以下是多位评审对同一篇论文的意见，请归纳出 3 条共性问题。 |
| `input` | 评审 1：文献综述不够聚焦，摘要表述需要修改。评审 2：章节之间重复较多，缺少整体比较总结。评审 3：写作逻辑尚可，但方法论部分解释不够充分。评审 4：图表说明不够规范，部分术语使用不一致。 |
| `target_output` | `["论文写作与表达仍需完善", "结构组织和章节衔接存在问题", "方法说明和总结不足"]` |
| `scoring_type` | `rule_based_judge` |
| `scoring_rule` | 先比对是否覆盖三类核心共性，再做简要人工或模型辅助判断。 |
| `privacy_status` | `desensitized` |
| `notes` | 跨评审一致性判断的核心原型。 |

### 原型 5：综合材料中的基础事实问答

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0005` |
| `task_family` | `consistency_check` |
| `subtask_type` | `compound_context_fact_qa` |
| `source_basis` | `SRC_008` + `SRC_003` |
| `instruction` | 根据以下综合材料，回答：该研究工作的主要产出形式是什么？只输出一句话。 |
| `input` | 材料摘要：某研究生围绕某类材料设计与合成开展研究，提交材料包括若干专家评语和 5 项论文成果。成果列表显示，主要产出为连续发表的研究论文，内容围绕相关材料设计、合成与性能分析。 |
| `target_output` | `主要产出形式是围绕该研究主题发表的一组研究论文。` |
| `scoring_type` | `semantic_match` |
| `scoring_rule` | 判断答案是否准确表达"研究论文"为主要产出形式。 |
| `privacy_status` | `desensitized` |
| `notes` | 适合作为复合材料一致性判断的基础原型。 |

### 原型 6：成果标题主题归类

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0006` |
| `task_family` | `claim_evidence_extraction` |
| `subtask_type` | `research_topic_classification` |
| `source_basis` | `SRC_003` |
| `instruction` | 请根据以下成果标题，判断其更接近哪一类主题：`方法设计`、`材料合成`、`性能分析`、`综述总结`。只输出一个标签。 |
| `input` | 成果标题示例：面向某类功能分子的合成路径优化及结构表征研究。 |
| `target_output` | `材料合成` |
| `scoring_type` | `exact_match` |
| `scoring_rule` | 标签完全一致计为正确。 |
| `privacy_status` | `desensitized` |
| `notes` | 后续可扩展为多标签任务。 |

### 原型 7：成果信息标准化抽取

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0007` |
| `task_family` | `claim_evidence_extraction` |
| `subtask_type` | `publication_field_extraction` |
| `source_basis` | `SRC_003` |
| `instruction` | 请从以下成果描述中抽取 `title`、`type`、`language` 三个字段，并输出 JSON。 |
| `input` | 成果描述：题目为《某类材料的可控合成与性能研究》，成果类型为期刊论文，标题语言为中文。 |
| `target_output` | `{"title":"某类材料的可控合成与性能研究","type":"期刊论文","language":"中文"}` |
| `scoring_type` | `schema_plus_exact_match` |
| `scoring_rule` | 检查字段完整性和字段值准确性。 |
| `privacy_status` | `desensitized` |
| `notes` | 适合作为结构化输出和抽取的桥梁任务。 |

### 原型 8：研究画像摘要生成

| 字段 | 内容 |
| --- | --- |
| `item_id` | `P0008` |
| `task_family` | `paper_summarization` |
| `subtask_type` | `research_profile_summary` |
| `source_basis` | `SRC_001` + `SRC_002` + `SRC_003` |
| `instruction` | 请根据以下综合信息，用 3 句话概括该研究生研究工作的特点，不要包含任何个人身份信息。 |
| `input` | 综合材料摘要：研究方向聚焦于某类功能材料设计与应用。多位评审认为其工作在选题和实验设计方面较完整，但在写作表达、总结比较和格式规范上仍有改进空间。已有若干篇与该方向相关的论文成果。 |
| `target_output` | `该研究工作围绕特定方向展开，具备较明确的研究主线。现有评审意见普遍认可其选题价值和实验基础。主要短板集中在写作表达、总结提升和呈现规范方面。` |
| `scoring_type` | `rubric_based` |
| `scoring_rule` | 根据是否覆盖研究方向、优点、问题三部分进行评分。 |
| `privacy_status` | `desensitized` |
| `notes` | 价值高，但比前几类更依赖评分 rubric。 |

## 6. 当前原型的任务族覆盖情况

| 任务族 | 已有原型数 | 原型编号 |
| --- | --- | --- |
| `paper_summarization` | 1 | P0008 |
| `claim_evidence_extraction` | 3 | P0001, P0006, P0007 |
| `quality_dimension_scoring` | 2 | P0002, P0003 |
| `consistency_check` | 2 | P0004, P0005 |

说明：

1. 第一版原型故意偏向"容易评分"的任务。
2. 开放生成型任务数量暂时较少。
3. `paper_summarization` 当前仅 1 条，v0 公开发布前需要再补 1-2 条。
4. 这符合 benchmark 起步阶段先求稳的策略。

## 7. 当前版本的意义

这 8 个原型的作用不是形成正式数据集，而是先验证三件事：

1. 现有真实数据是否能被安全地改写成 benchmark 条目。
2. 第一版任务是否能设计出相对稳定的评分方式。
3. 哪些任务适合先做，哪些任务需要延后。

## 8. 下一步建议

当前建立完原型后，最合适的下一步是：

1. 建立"条目 schema 与评分规则说明"。
2. 对这 8 个原型做第一轮可执行性审查。
3. 补足 `paper_summarization` 任务族至少到 2-3 条。
4. 再决定第一版 benchmark 正式纳入哪 3 到 4 类任务。

在这一步之前，不建议直接扩大样本规模。
