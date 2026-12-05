
# 同时启动多个 Agent，其中一个卡住了怎么办？

假设要检索 20 个网站，每个请求耗时不同，其中一个一直没有响应。

直接写 `Promise.all()`，既没有限制请求数量，也不会自动处理超时；其中一个拒绝后，其他已经启动的任务也不会因此自动取消。

可以这样设计：

- **并发池**：最多同时执行 3 个，完成一个再启动下一个。
- **单任务超时**：例如超过 30 秒，就请求取消该任务。
- **整体截止时间**：例如整次研究最多 3 分钟。
- **部分成功策略**：明确哪些结果必须齐全，哪些失败可以接受。

这里的 **并发池，本质上是管理执行名额**。`Promise.allSettled()` 可以收集成功和失败，但本身不限制并发。

还要分清：**不再等待，不等于实际停止。** 
`Promise.race()` 超时只能让等待先结束；
取消需要把 `AbortSignal` 传给支持它的底层操作。即使取消本地请求，远端也可能已经执行。[Node.js v26.10.0 Documentation](https://nodejs.org/api/globals.html?utm_source=chatgpt.com)

阅读：[Node.js AbortController](https://nodejs.org/api/globals.html#class-abortcontroller)。


#  子 Agent 返回的结果，父 Agent 看不懂怎么办？

你让检索 Agent 返回资料，它有时返回数组，有时返回一段文字，有时漏掉来源。

解决办法是建立**输入输出契约**，例如成功结果必须包含：

```
{
  taskId: "task-123",
  status: "succeeded",
  output: {
    summary: "...",
    sources: ["https://..."]
  }
}
```

在接收结果时，用 Schema 检查字段、类型和限制；校验不通过，就明确标记结果无效，再决定修复或重试。

**TypeScript 类型主要约束开发时的代码；Schema 校验负责检查运行时真正收到的数据。** 模型输出、HTTP 响应、队列消息都属于需要检查的边界。[Zod](https://zod.dev/basics?utm_source=chatgpt.com)

向前端推送进度，可以使用 SSE；任务提交、取消等操作仍通过普通 HTTP 接口。SSE 连接断开后，后台任务是否继续，应由产品规则决定，而不是由连接存活决定。

阅读：[Zod 基础用法](https://zod.dev/basics?utm_source=chatgpt.com)、[MDN SSE 教程](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events?utm_source=chatgpt.com)。

#  A、B 完成后才能执行 C，怎么组织？

例如：A 搜集资料，B 获取数据库信息，C 综合两者生成报告。

需要同时描述两件事：

|机制|回答的问题|
|---|---|
|**状态机**|一个任务现在处于什么状态，允许转到什么状态？|
|**依赖图**|哪些任务完成之后，另一个任务才可以开始？|

任务可以有 `pending、running、waiting_approval、succeeded、failed、cancelled` 等状态。

调度器检查：**C 仍待执行，而且 A、B 都已成功，才允许启动 C。** 若允许接受部分结果，就另外写清触发条件。

等待人工确认时，保存 `waiting_approval`，释放执行资源；收到确认事件后再继续。

**LLM 可以提出执行计划，状态转换、依赖检查和次数上限由程序执行。** 状态机的价值，就是让合法行为和异常行为都有明确边界。[stately.ai](https://stately.ai/docs/finite-states?utm_source=chatgpt.com)

阅读：[Stately：有限状态](https://stately.ai/docs/finite-states?utm_source=chatgpt.com)。

---

**④ 执行到一半，服务重启了怎么办？**

如果任务进度只存在变量里，重启后就会消失。

建议先区分这些数据：

|数据|含义|
|---|---|
|Session|用户的一段对话|
|Run|一次完整任务执行|
|Task|其中一个子任务|
|Attempt|某个任务的一次执行尝试|
|Artifact|报告、代码、检索结果等产物|

在关键节点保存状态和结果。重启后，先读取这些记录，再决定哪些任务已经完成、哪些需要继续、哪些执行结果不确定。

这就是**检查点**：保存足以继续执行的进度。

**数据库事务应尽量短。** 可以把“保存结果＋标记成功”放进同一个事务，但不要开着事务等待模型生成几十秒。

Temporal 的持久化工作流，是进一步学习“执行历史如何支撑恢复”的例子；第一版可以先用数据库任务表实现简单恢复。[Temporal Documentation](https://docs.temporal.io/workflow-execution?utm_source=chatgpt.com)

阅读：[Temporal Workflow Execution](https://docs.temporal.io/workflow-execution?utm_source=chatgpt.com)。

---

**⑤ 两个 Agent 同时认领了同一个任务怎么办？**

容易出问题的写法是：

> 先查任务是否待执行，再单独更新为执行中。

两个执行者可能同时查到“待执行”，然后都开始工作。

可以用数据库的**条件更新**完成原子认领：

```
UPDATE tasks
SET status = 'running', owner = $2
WHERE id = $1 AND status = 'pending'
RETURNING id;
```

只有返回一行的执行者才认领成功；返回零行，说明条件不满足，不能继续执行。检查与修改放在同一个数据库操作里，避免应用层“先检查、后行动”的竞态。[postgresql.org](https://www.postgresql.org/docs/current/sql-update.html?utm_source=chatgpt.com)

如果是同时修改黑板，可以增加 `version`：

> 只有版本仍为我读到的版本，才允许更新，并把版本加一。

这叫**乐观锁**。它能发现冲突；发现后如何重新读取、合并结果，仍需业务规则处理。

阅读：[PostgreSQL 事务隔离](https://www.postgresql.org/docs/current/transaction-iso.html?utm_source=chatgpt.com)。

---

**⑥ 任务要运行几分钟，HTTP 请求一直挂着吗？**

可以把“接受任务”和“执行任务”拆开：

1. 接口接收请求，持久化任务，返回 `taskId`。
2. 后台 Worker 获取任务并执行。
3. 前端通过查询接口或 SSE 获取进度。

**消息队列负责让任务等待可用的执行者。** Worker 完成处理后发送确认；未确认就崩溃的任务，可以按队列机制重新投递，因此执行逻辑必须考虑重复处理。[RabbitMQ](https://www.rabbitmq.com/tutorials/tutorial-two-javascript?utm_source=chatgpt.com)

这里还有一个典型后端问题：

> 数据库创建任务成功了，但向队列发送消息失败了。

进阶方案是 **Outbox**：在同一个数据库事务中写入任务和“待发送消息”，再由后台程序负责投递。这样就能发现并补发未发送的消息；消费者仍需处理重复。[AWS Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html?utm_source=chatgpt.com)

阅读：[RabbitMQ 工作队列教程](https://www.rabbitmq.com/tutorials/tutorial-two-javascript?utm_source=chatgpt.com)、[AWS Outbox 模式](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html?utm_source=chatgpt.com)。

---

**⑦ Worker 崩溃了，重试会不会重复执行？**

最棘手的情况是：

> 外部系统已经成功创建报告，但响应丢失了。你的系统以为失败，再创建一次。

这需要**幂等**：同一次业务操作重复请求，不能产生额外效果。

为操作生成稳定的幂等键，重试沿用同一个键。目标服务识别到重复请求后，返回已有结果。**幂等键对应业务操作，不应每重试一次就重新生成。** 如果外部系统不支持幂等，则可能需要查询核对，不能仅靠本地标记保证不重复。[aws.amazon.com](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/?utm_source=chatgpt.com)

其他恢复机制分别解决不同问题：

- **退避重试**：暂时失败后隔一段时间再试，并限制次数。
- **心跳**：执行者定期报告自己仍在运行。
- **租约**：执行权有有效期，过期后允许接管。
- **补偿**：用后续业务动作修正已产生的效果，例如取消已创建的资源。

租约过期也不证明旧 Worker 已停止；写入结果时还应校验执行者身份或递增的执行代号，拒绝旧执行者的提交。

阅读：[AWS：用幂等 API 安全重试](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/?utm_source=chatgpt.com)。

---

**⑧ Agent 越开越多，模型额度和费用失控怎么办？**

需要区分四个控制维度：

|控制|示例|
|---|---|
|并发限制|同时最多 3 次模型调用|
|速率限制|每分钟最多发起 60 次请求|
|背压|队列积压后，让上游减速、等待或拒绝新任务|
|预算限制|一次 Run 最多 20 次调用或指定费用|

**并发数少，不代表请求速率低。** 如果每次调用很快，同时只执行三个，也可能在一分钟内发出大量请求。队列系统通常将并发和限流分别配置。[BullMQ](https://docs.bullmq.io/guide/rate-limiting?utm_source=chatgpt.com)

多 Agent 还应限制任务树深度和子任务总数。

预算可以在调用前预留额度，完成后按实际消耗结算，避免多个子 Agent 同时读到“余额充足”，然后一起超支。

阅读：[BullMQ 限流](https://docs.bullmq.io/guide/rate-limiting?utm_source=chatgpt.com)。

---

**⑨ 用户说“卡住了”，怎么知道卡在哪里？**

只记录“开始了”“失败了”，通常无法定位问题。

至少给日志带上：

```
runId、taskId、attemptId、agentId
```

再区分三种观察方式：

- **日志**：某一步具体发生了什么。
- **指标**：失败率、队列长度、耗时分布、费用是否异常。
- **Trace**：一次任务从父 Agent 到子 Agent，再到模型和工具的完整调用关系。

一次模型调用可以对应一个 Span，记录开始、结束、错误等信息；父子 Span 组成 Trace。跨 HTTP 或队列传递上下文，才能把链路接起来。[OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/?utm_source=chatgpt.com)

尤其要分别记录**排队耗时和执行耗时**，才能判断是资源不够，还是实际调用太慢。

阅读：[OpenTelemetry：Traces](https://opentelemetry.io/docs/concepts/signals/traces/?utm_source=chatgpt.com)。

---

**⑩ 子 Agent 能调用工具，会不会越权或互相覆盖文件？**

权限应在工具执行入口检查：当前用户、当前任务、当前 Agent，是否允许对这个资源执行该操作。

例如，检索 Agent 只能读取资料；修改代码的 Agent 只能访问指定工作区。**Prompt 中的约束需要有实际权限检查配合。** OWASP 建议默认拒绝，并对每次请求验证权限。[OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html?utm_source=chatgpt.com)

多个 Coding Agent 可以使用独立 Git worktree，减少直接覆盖文件的冲突，再统一合并。

但 **worktree 只隔离工作目录，不提供安全沙箱**。执行不可信代码，还需要操作系统权限、容器或其他执行隔离机制。

阅读：[OWASP 授权指南](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html?utm_source=chatgpt.com)。

---

**你现在先练 ①②③④，再补 ⑤⑦。** 用一个小项目逐步增加故障：

> 父 Agent 分派两个任务，限制并发、校验返回值、保存进度；随后模拟超时、进程重启和重复执行。

每次只解决一个问题，并问自己：**“这个机制保护了什么？它又不能保证什么？”** 这是把零散知识变成后端判断力最关键的一步。