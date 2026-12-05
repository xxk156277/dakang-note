## 结论

成熟 Agent 的共同方向不是“塞进更大的上下文”，而是：

> 保留原始历史 → 构造有预算的请求快照 → 压缩旧过程 → 固定关键约束 → 必要时回查原始证据。

其中：

- Codex：模型原生压缩最强，适合超长连续任务。
- Claude Code：规则文件、自动记忆和会话摘要边界最清楚。
- Hermes：客户端压缩策略最透明、最精细。
- WorkBuddy：更像外部记忆与知识系统，不是独立会话压缩器。
- Gemini CLI：工具结果治理最细，采用多层裁剪、蒸馏和掩码。
- OpenCode V2：结构化 checkpoint 与指令版本管理较强。
- Pi：实现简单、可审计、扩展性好，适合学习和二次开发。

最重要的一点：没有任何产品能“阻止幻觉”。压缩只能缓解上下文污染和注意力稀释，同时又会引入新的“摘要遗漏、错误合并、约束漂移”风险。
## 一、必须区分的四种“记忆”

```mermaid
flowchart LR
    A[完整会话历史<br/>Canonical History] --> B[上下文压缩<br/>Compaction]
    B --> C[本次请求快照<br/>Context Snapshot]

    D[项目规则<br/>AGENTS.md / CLAUDE.md] --> C
    E[跨会话长期记忆<br/>Preferences / Facts] --> F[相关性检索]
    F --> C
    G[文件、日志、Artifact<br/>原始证据] --> H[按需回查]
    H --> C

    C --> I[LLM]
```

- 会话历史：完整的 User、Assistant、Tool Call、Tool Result。
- 工作记忆：当前请求真正提交给模型的有限上下文。
- 压缩摘要：旧会话的有损投影，不等于事实数据库。
- 长期记忆：跨会话保存的偏好、项目事实、决策和经验。

很多系统的问题，来自把“压缩摘要”直接当成“长期可信事实”。

---

## 二、主流 Agent 对比

| Agent       | 会话压缩方式                                                               | 长期记忆方式                                                    | 主要优点                                               | 主要风险                                           |
| ----------- | -------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------- |
| Codex       | 超阈值调用 Responses `/compact`，返回替代历史和 opaque encrypted compaction state | 两阶段提取：单会话 rollout summary → 全局 `MEMORY.md`、summary、skills | 模型原生支持跨窗口；压缩状态不只是普通文本摘要；长期记忆采用渐进披露                 | 压缩内容不可审计；服务端依赖强；自动生成记忆仍可能提炼错误                  |
| Claude Code | 先清理旧 Tool Output，再自动或手动 `/compact`；支持指定压缩重点                          | `CLAUDE.md`、规则文件、Auto Memory 主题文件                         | 人工规则、自动记忆、会话摘要边界明确；压缩后重新注入根规则                      | 对话中临时约束可能丢失；摘要时模型本身已经处于 context rot 状态         |
| Hermes      | Agent 50% 主压缩 + Gateway 85% 兜底；保留首部、近期尾部、真实用户消息和机械锚点                 | SQLite 会话、可检索旧历史、独立 Memory/Skills                         | 阈值、Token、尾部预算、失败冷却和恢复指针都可配置；最透明                    | 实现复杂；依赖摘要模型；极端情况下摘要服务不可用会丢弃中段                  |
| WorkBuddy   | 活跃会话主要继承 Claude Code 压缩                                              | Hindsight + pgvector；分层摘要树、语义检索、Source Reference          | 持久化、可检索、可下钻、带来源指针；适合个人/项目长期记忆                      | 它不是独立的会话压缩器；检索错误、旧记忆和反思模型会造成记忆污染               |
| Gemini CLI  | 历史压缩、消息限额、Tool Output 蒸馏、旧结果掩码多层并用                                   | `GEMINI.md` 层级规则、会话持久化、Memory 工具                          | 对 Tool Output 这种最大 Token 消耗源治理很细；保留最新轮次            | 策略和阈值较多；裁剪、摘要、掩码叠加后较难定位信息在哪层丢失                 |
| OpenCode V2 | 生成结构化 checkpoint，再附加有限近期尾部；原始消息仍持久化                                  | Session checkpoint 和指令 epoch                              | 摘要必须包含 Objective 等结构，否则重试；预算包含系统提示和工具定义            | 尾部不是原文完整复制，Tool Output 被限制；checkpoint 仍是模型生成内容 |
| Pi          | 超过 `contextWindow-reserveTokens` 时，总结旧消息，默认保留近期约 20K Token           | JSONL 会话树；无内建跨会话语义记忆                                      | 数据流简单；保留原始历史；合法切点保护 Tool Call/Result；可通过 hook 替换压缩 | 主要依赖单份文本摘要；重复摘要可能逐轮漂移；缺少自动长期记忆                 |

### 1. Codex：模型原生 compaction

Codex 当前公开机制是：到达 `auto_compact_limit` 后，把历史交给 Responses Compaction Endpoint，返回新的历史项，其中包含 opaque `compaction` item。OpenAI 称其可以保存模型对原会话的“潜在理解”；这属于官方能力说明，并不代表外部可以逐字段审计其保真度。[^1]

Codex 还有独立的跨会话记忆流水线：

1. 从历史 rollout 中提取结构化 raw memory 与 rollout summary。
2. 再由 consolidation agent 合并成常驻摘要、可搜索索引、详细记录和技能。
3. 新任务只常驻加载很小的 summary，需要时再搜索详细记忆。[^2]

它的核心优势是“模型原生压缩 + 渐进式长期记忆”。弱点是压缩状态不透明，更适合托管模型生态。

### 2. Claude Code：可控的文本摘要

Claude Code 会先清理旧工具输出，必要时再总结会话。`/compact` 可以附带关注点，例如只保留 API 修改相关信息。根目录 `CLAUDE.md` 和 Auto Memory 会在压缩后重新从磁盘加载，而只存在于早期对话中的指令可能丢失。[^3]

Auto Memory 也采用渐进披露：启动时只加载 `MEMORY.md` 前200行或25KB，详细主题文件按需读取。[^4]

优势是容易理解和人工纠正；问题是摘要质量依赖压缩时模型的判断。Anthropic 自己也指出，模型不知道后续工作方向时，可能把之后需要的信息从摘要中删掉。[^5]

### 3. Hermes：最完整的客户端工程策略

Hermes 默认存在两道防线：

- Agent Loop 内根据真实 API Token，在约50%触发正常压缩。
- Gateway 在约85%执行会话卫生兜底，避免跨平台积累后直接溢出。[^6]

当前 `lean` 策略不是简单“旧消息变摘要”，而是组合：

- 2.5% 上下文窗口、限制在10K～25K的原文尾部；
- 至少保留最近20条消息和一条真实用户消息；
- 首部系统信息；
- 结构化 session log；
- 路径、SHA、PR、错误字符串等由正则机械提取的锚点；
- 原用户消息的原文引用；
- 指向完整旧历史的 `session_search` 恢复入口。[^7]

这比单纯摘要可靠，因为“精确标识符”和“自然语言结论”采用了不同保留策略。

### 4. WorkBuddy：外部记忆优先

这里按 `docs.work-buddy.ai` 的开源 WorkBuddy 分析。它建立在 Claude Code 之上，因此活跃会话的压缩主要继承 Claude Code。

它自己的重点是：

- `Source × Strategy × Store` 摘要框架；
- 摘要以树形 `SummaryNode` 保存；
- 子节点携带指向原始事件的 `source_ref`；
- 增量更新只重写尾部，已完成节点保持不变；
- 先检索粗摘要，再下钻原始会话；
- Hindsight 负责个人偏好、习惯和语义记忆。[^8]

这类架构最适合“记住多年项目事实”，但不应把语义检索结果直接视为事实，需要再查来源。

### 5. Gemini CLI：工具输出分层治理

Gemini CLI 把问题拆得更细：

- 会话达到预算后整体压缩；
- 单条消息有最大预算；
- 巨型 Tool Output 可蒸馏；
- 较旧工具结果会被 mask；
- 最新轮次和近期工具结果受到保护；
- `PreCompress` hook 可以在压缩前保存或分析历史。[^9]

它的启发是：上下文膨胀通常不是用户对话，而是日志、网页、Diff、测试输出。应优先处理 Tool Result，再考虑总结人类对话。

### 6. OpenCode V2：结构化 checkpoint

OpenCode V2 在请求前估算最终系统提示、消息和工具声明的总量，临界时生成 checkpoint。摘要必须包含 Objective 等模板章节，否则会再请求一次修复；原始消息不会删除，后续请求从最新 checkpoint 开始。[^10]

它还有“instruction epoch”：压缩边界与项目指令变更分开记录，降低新旧规则被摘要混在一起的风险。

### 7. Pi：最适合学习的最小实现

Pi 的流程非常直接：

```
完整 JSONL 会话树
  → 找合法切点
  → 旧消息生成结构化摘要
  → 保存 CompactionEntry
  → 请求上下文 = 摘要 + 最近约 20K Token
```

它不会删除原始 JSONL；`firstKeptEntryId` 指向未压缩尾部。切点不会破坏 Tool Call/Result 关系，连续压缩时会把 previous summary 纳入下一轮。[^11]

Pi 特别适合作为 DKAgent 的学习参照，因为机制简单、可替换、可测量；但要额外建设长期记忆与证据恢复。

---

## 三、它们如何降低长上下文幻觉

严格说，存在两类相反风险：

1. 上下文过长：注意力稀释、旧指令干扰、关键信息“丢在中间”。经典研究发现，关键信息位于长输入中段时，模型利用率会明显下降。[^12]
2. 压缩过度：约束被遗漏、多个事件错误合并、摘要中的推断被升级成事实。

因此，成熟方案采用的是组合防线：

- 预算防线：在硬上限前预留输出、系统提示、工具声明和安全余量。
- 类型化保留：规则、ID、路径、错误文本尽量原文保存；日志和过程允许摘要。
- 近期尾部：当前目标和最新修改不参与压缩。
- 原始记录不删除：摘要只是请求投影，不能成为唯一真相。
- 恢复指针：摘要保留文件路径、Artifact ID、消息范围或搜索入口。
- 重新验证：继续执行前重新读取 Git、文件、测试和外部状态。
- 不确定性表达：摘要无法确认的内容进入 `unknowns`，不能补全。
- 重复压缩评测：一次压缩成功不能证明多轮仍可靠。

2026年的一项研究甚至报告，同一安全规则经过多轮统一文本压缩后保留率会快速下降；它提出按知识类型分别选择原文保留、分解或检索，而不是统一摘要。该论文较新，结论仍需要更多独立复现，但指出的风险与各产品工程设计一致。[^13]

---

## 四、对 DKAgent 最值得采用的组合

结合你此前的 DKAgent/Pi 研究记录——本轮没有重新检查当前源码——推荐的目标不是复制某一个产品，而是：

```
Canonical Session
  ├─ Pinned：目标、用户约束、权限、关键 ID，原文
  ├─ Working Tail：最近若干完整 Tool Call/Result 组
  ├─ Typed Checkpoint：进度、决策、失败、下一步、Unknown
  └─ Evidence Store：完整日志、文件、Artifact、Trace，可检索恢复
```

压缩顺序应固定为：

1. 确定性裁剪旧 Tool Output，但保留命令、路径、状态、Hash 和恢复引用。
2. 按完整 Tool Call/Result 组选择切点。
3. 生成类型化 checkpoint，而非自由散文。
4. 对规则、用户否定、权限和关键标识符采用机械抽取或原文固定。
5. 压缩后执行一次 Reality Check：当前 Git、文件、测试结果是否支持摘要中的完成状态。
6. 找不到证据时输出“未知/待验证”，不能依据摘要继续补全。

评价指标不要只看 Token 降低率，还应包含：

- `GoldFactRecall`：关键事实保留率。
- `ConstraintRecall`：规则和用户否定保留率。
- `UnsupportedClaimRate`：摘要新增无证据断言的比例。
- `TaskContinuationPass`：压缩后能否继续完成原任务。
- `RecoverySuccess`：能否通过引用找回原始证据。
- `C0 → C1 → C2 → C3`：连续多次压缩后的退化曲线。

你此前记录的方向——完整历史与请求级 `ContextSnapshot` 分离、完整 Tool Call/Result 组、摘要失败时确定性降级、通过 GoldFact 和重复压缩评测语义质量——仍与目前主流设计高度一致，但这些 DKAgent 状态可能已经变化，应在实施前重新核对当前检出。

## Sources

[^1]: OpenAI, [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/).  
[^2]: OpenAI Codex, [Memories pipeline README](https://github.com/openai/codex/blob/main/codex-rs/memories/README.md).  
[^3]: Anthropic, [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works).  
[^4]: Anthropic, [How Claude remembers your project](https://code.claude.com/docs/en/memory).  
[^5]: Anthropic, [Using Claude Code: session management and 1M context](https://claude.com/blog/using-claude-code-session-management-and-1m-context).  
[^6]: Nous Research, [Hermes Context Compression and Caching](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/developer-guide/context-compression-and-caching.md).  
[^7]: Nous Research, [Hermes compression configuration and lean-tail strategy](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/developer-guide/context-compression-and-caching.md).  
[^8]: WorkBuddy, [Summarization Framework](https://docs.work-buddy.ai/handbook/architecture_summarization-framework/)；[Memory](https://docs.work-buddy.ai/handbook/memory/).  
[^9]: Google, [Gemini CLI configuration](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md)；[ChatCompressionService](https://github.com/google-gemini/gemini-cli/blob/main/packages/core/src/context/chatCompressionService.ts).  
[^10]: OpenCode, [Compaction](https://opencode.ai/v2/docs/compaction).  
[^11]: Pi, [Compaction & Branch Summarization](https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/compaction.md).  
[^12]: Liu et al., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172).  
[^13]: Zerhoudi et al., [The Compaction Cliff in Long-Running AI Agent Memory](https://arxiv.org/abs/2608.22752).