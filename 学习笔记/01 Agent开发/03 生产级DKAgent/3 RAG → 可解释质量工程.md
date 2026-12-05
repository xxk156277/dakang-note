
# 目标

RAG 已经有较强基础，继续加深的重点不是增加算法名词，而是：

- 为什么 Hybrid 提升或不提升
- Cross-Encoder/LLM Rerank 何时值得成本
- Query Rewrite、过滤、Rerank 的消融对照
- 引用裁判假阴性分析
- Dataset 版本、失败分类、回归门禁
- 小样本结果不能外推生产效果

## 结论

这六点不是六门平行课程，而是一条诊断链：

```
数据集可信
→ 检索是否召回
→ 排序是否正确
→ Context 是否保留证据
→ 回答是否忠实
→ 裁判是否判对
→ 延迟与成本是否值得
```

你当前最应该做的不是添加 Rerank，而是先完成一次 **Bad Case 分层归因**。

## 1. 为什么 Hybrid 有时提升、有时不提升

当前已经出现两种结果：

- 通用知识集：Recall@3 从 **0.85 → 0.90**，说明 BM25 帮助了 `Tool`、`ESM/CommonJS` 等精确术语问题。
- NocoBase SOP：Dense、Hybrid 都是 **100%**，Hybrid 还从 191ms 增至208ms，说明语义检索已经足够，BM25 没产生增量价值。

因此正确结论是：

> Hybrid 主要补充专有名词、错误码、API 名称等词法信号，不是默认优于 Dense。

## 2. 什么情况下才加 Rerank

先检查正确文档的位置：

|现象|应优化的位置|
|---|---|
|正确 Chunk 未进入 Top-24|Chunk、Embedding、Rewrite、过滤|
|正确 Chunk 在 Top-24，但不在 Top-3|Rerank|
|Top-3 已正确，答案仍错误|Context、Prompt、引用约束|
|答案正确，但裁判判错|裁判系统|

选择上：

- **Cross-Encoder**：相关性任务稳定、便宜、延迟较低。
- **LLM Rerank**：适合复杂业务规则、多跳关系，但成本高且有随机性。

只有“低排序”是主要失败原因，并且质量收益覆盖 P95 延迟和 Token 成本，才值得引入。

## 3. 消融实验怎么做

一次只改变一个变量：

```
A：Dense
B：Dense + BM25 + RRF
C：B + Rerank
D：C + Query Rewrite
E：D + Metadata Filter
```

每组使用完全相同的：

- 数据库快照与 Chunk
- 评测问题
- Embedding、生成模型和 Prompt
- Top-K 与随机参数

同时记录 Recall@3、MRR、事实覆盖、引用支持、拒答准确率、P50/P95 延迟和 Token。不能只看最终回答分数，否则无法知道收益来自哪一层。

## 4. 当前最值得研究：引用裁判假阴性

现有 SOP 数据中：

- 视觉增强后事实完整性：**76.5% → 86.3%**
- 引用支持率：**64.7% → 58.8%**

这说明至少存在三种可能，当前无法直接判断是哪一种：

1. 回答增加了证据外措辞；
2. 引用绑定错了证据编号；
3. LLM 裁判发生假阴性。

需要人工复核问题案例，并分别标注：

```
retrieval_correct
evidence_sufficient
answer_fact_correct
citation_entails_claim
extra_unsupported_claim
judge_correct
```

然后计算裁判相对人工标签的混淆矩阵，而不是直接把 `citationSupported` 当真值。

## 5. Dataset 与回归门禁

每份结果至少绑定：

```
datasetVersion + corpusSnapshot
+ chunkVersion + embeddingModel
+ retrievalConfig + promptVersion
+ generationModel + judgeVersion
```

门禁建议分层：

- 确定性指标，如数据格式、Recall、引用编号合法性，可以直接阻断。
- LLM 裁判指标在完成人工校准、多次重复和波动分析前，只报警，不宜直接阻断。

## 当前唯一动作

人工复核 SOP 基线里的问题案例，输出“问题—失败层—证据—建议修复”表。

完成标准：每个案例能够明确归入“召回、排序、Context、生成、引用、裁判”之一；只有确认多个案例属于排序问题后，才开始 Rerank 实验。暂时不做 Query Rewrite 和 Rerank 实现。