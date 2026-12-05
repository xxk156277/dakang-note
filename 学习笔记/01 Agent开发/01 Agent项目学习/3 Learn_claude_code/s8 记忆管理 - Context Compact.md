- 四层压缩策略, 便宜的先跑贵的后跑
- **Harness 层**: 压缩 — 干净的记忆, 无限的会话

### 问题

多轮对话后，上下文中有bash、read、write的结果，有skill中的内容，有某个文件（可能1000行）等，满了之后，API直接拒绝

### 解决

在每轮LLM调用前，插入三层预处理器（0 API），token仍然超阈值时，触发LLM摘要（1 API)，API报错后应急裁剪

#### 设计原则
便宜的先跑，贵的后跑
能改文本 -> 不删整条
能删整条 -> 不调用LLM

![[Pasted image 20260620235849.png]]

#### L3 tool_result_budget - 大结果落盘
统计最后一条 user 消息里所有 `tool_result` 的总大小。超过 200KB → 按大小排序，从最大的开始落盘到 `.task_outputs/tool-results/`，上下文里只留 `<persisted-output>` 标记 + 前 2000 字符预览。模型看到标记后知道完整内容在磁盘上，需要时可以重新读。
#### L1 snip_compact - 裁掉无关旧对话
消息数超过 50 条 → 保留头部 3 条（初始上下文）和尾部 47 条（当前工作），中间裁掉；唯一额外边界条件是，不能把 `assistant(tool_use)` 和后面的 `user(tool_result)` 拆开

#### L2 micro_compact - 旧工具结果占位
Agent 连续读了 10 个文件。第 1-7 次的完整内容还躺在上下文里，早就不需要了，但占着大量空间。

只保留最近 3 条 `tool_result` 的完整内容，更旧的替换为一行占位符
#### L4: compact_history — LLM 全量摘要
1. **保存 transcript**：完整对话写入 `.transcripts/`，JSONL 格式。transcript 保留了可恢复记录，但模型的活跃上下文里只剩摘要。对模型当下推理来说，细节已经不在上下文中了。教学代码没有提供 transcript 检索工具。
2. **LLM 生成摘要**：把对话历史发给 LLM，要求保留当前目标、重要发现、已改文件、剩余工作、用户约束等关键信息。
3. **替换消息列表**：所有旧消息被替换为一条摘要。教学版只保留摘要；真实 Claude Code 会在 compact 后重新附加部分最近文件、计划、agent/skill/tool 等上下文。
4. **熔断器**：连续失败 3 次后停止重试，防止死循环浪费 API 调用。

#### 应急: reactive_compact
比 compact_history 更激进，从尾部回退，但仍要避免留下孤立 `tool_result`。