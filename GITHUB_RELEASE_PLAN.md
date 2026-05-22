# GitHub 发布计划 V0

## 1. 发布目标

第一版 GitHub 发布的目标不是“把全部数据放出去”，而是先建立一个可信的 benchmark 项目入口。

第一版要做到：

1. 看得懂项目是什么
2. 能看到 benchmark 的结构
3. 能拿公开样例跑通
4. 能看到初步 baseline 结果

## 2. 建议公开内容

### 必公开

1. `README.md`
2. benchmark 方法说明
3. 任务 taxonomy
4. benchmark schema
5. 评测协议
6. 隐私约束
7. 公开 dev 样例
8. baseline 结果模板或第一轮结果

### 可延后公开

1. 更大规模的公开开发集
2. benchmark runner 实现细节
3. 更完整的任务样例集

### 不公开

1. 原始数据库数据
2. 可回指个人的信息
3. 私有测试集答案

## 3. 仓库推荐结构

```text
LocalDB-AgentBench/
  README.md
  docs/
  data/
    public_dev/
  results/
  runner/
  website/
```

## 4. 第一版发布节奏

### Step 1

先发布方法骨架：

1. README
2. 项目总览页
3. benchmark schema
4. 评测协议
5. 隐私约束

### Step 2

补公开样例：

1. 公开 dev 样例
2. 条目样例说明
3. baseline 结果模板

### Step 3

补第一轮结果：

1. 至少 3 个本地模型的 baseline
2. 每类任务的平均表现
3. 失败模式概览

## 5. README 首页建议结构

第一屏建议回答：

1. 这是什么 benchmark
2. 为什么做
3. 测什么
4. 怎么运行
5. 公开什么，不公开什么

## 6. 第一版成功标准

只要满足以下条件，就可以认为 GitHub 第一版可以上线：

1. 项目叙事统一
2. benchmark schema 固定
3. 评测协议固定
4. 至少有一份公开样例
5. 至少有一份 baseline 结果模板或示例结果

## 7. 后续版本升级

后续版本逐步补：

1. 更多公开样例
2. benchmark runner
3. 双 Agent 协作 benchmark
4. 多 Agent 协同 benchmark
