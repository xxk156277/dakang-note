
- **发生了什么**：实际执行路径、分支、并行和重试。
- **为什么这样做**：模型输入、工具定义、检索证据、路由决策。
- **为什么失败**：区分 Provider、JSON、Schema、业务校验、工具副作用。
- **花了多少**：端到端及各 Span 延迟、Token、缓存 Token、成本。
- **结果好不好**：正确性、证据覆盖、工具选择、用户反馈、回归对比。


# DKAgnet 的 Trace 是怎么设计的

DKAgent 的 Trace 采用 `Session → Trace → Typed Span` 三层模型，一次 Agent Turn 是一条 Trace，内部记录 Step、Context、Model、Tool、Memory 和 Artifact Span。运行时用 `AsyncLocalStorage` 自动传播父子上下文，通过 revision 管理 Span 的 running 和 terminal 快照，并持久化到 SQLite。读取时统一生成带完整性诊断的 `TraceDocument`，CLI 和 Web 共用同一份数据。Trace 整体是旁路能力，写库或展示失败不能影响 Agent。它主要解决执行回放和分层故障定位；答案质量由独立的 Agent Eval 负责。


设计 Trace，主要是可视化Agent运行机制和故障定位，为了解决 Agent 出现 badcase 时，只看普通日志无法回答“模型实际收到了什么、为什么调用这个工具、失败发生在哪一层”的问题

### 数据模型

数据模型上，我把 Session、Trace 和 Span 分开。Session 表示连续对话；
一次 Agent Turn 对应一条 Trace；Trace 内部则由 Typed Span 构成，例如 `agent.turn → agent.step → context.build → model.generate → tool.execute`；每个 Span 都有 `traceId、spanId、parentSpanId、状态、时序、输入输出、Token 和错误信息`，因此可以恢复完整的执行因果链，而不是依靠字符串日志拼接

### 分析案例

一个实际案例是面试记录结构化时，表面上只看到工具失败。通过 Trace 可以确认模型调用本身已经正常结束，JSON 也能够解析，真正失败的是后面的业务关系校验。这个案例让我把 Provider 错误、结构化解析错误和业务校验错误分层记录。还要区分 `Span status=ok` 和 `tool.output.success=false`：前者表示工具调用协议正常完成，后者表示工具返回了业务失败。


### 追问

**为什么不用普通日志？**

> 日志适合记录离散事件，Trace 强调一次执行中的因果关系。Agent 有循环、模型调用、工具调用和检索，只记录时间顺序不足以恢复父子关系和失败层级。

**Trace 写库失败怎么办？**

> Trace 是旁路能力。写入异常单独告警，但不能覆盖业务结果；否则观测系统反而会成为 Agent 的单点故障。

**为什么模型输入输出要保存？**

> 为了复现 badcase，但 DKAgent 是本地环境。生产环境不能直接照搬，需要脱敏、加密、权限、保留周期，大 Payload 还应放对象存储，Span 只保存引用。

**如果流量扩大十倍怎么办？**

> SDK 异步批量上报，使用 OTLP Collector；错误、慢请求和低评分 Trace优先保留，正常请求采样；Trace 元数据进查询存储，大输入输出进入冷存储。


用户终端或者进程被杀死怎么办

DKAgent 采用增量快照落库，每次 revision 更新都通过独立事务提交。可控中断会通过异常冒泡保存 error 终态；进程强杀则保留最后一次 running 快照，重启后由 TraceDocument 标记为不完整。当前没有独立 cancelled 状态，这是后续可以增强的边界。