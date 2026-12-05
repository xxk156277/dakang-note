
> 现状：目前 Session 能恢复对话，但还不能证明任务执行到一半、进程退出后可以继续。

# 目标

- `queued/running/waiting_approval/completed/failed`
- 持久化 Inbox、Checkpoint、租约
- Tool 幂等键和重复执行保护
- 崩溃恢复、超时、重试、取消
- 多 Session 并发与单 Session 串行

这是最重要的提升点


# Durable Workflow Runtime（持久化工作流运行时）

它要解决的核心问题是：

> Agent 进程随时可能死亡、网络可能断开、Tool 可能已经产生副作用，但任务仍能判断自己做到哪里，并安全继续。

理解全景时，可以分成三层：

```
控制层：接收任务、排队、调度、审批、取消
执行层：Agent Loop、Step、Tool Attempt、Checkpoint
观测层：Event Log、Trace、进度推送、断线重连
```

## 一、需要掌握的知识

### 1. 状态机与领域建模

首先要区分：

- `Session`：用户长期对话容器
- `Run`：一次任务执行
- `Step`：一次模型调用或工具执行
- `Attempt`：Step 的某次尝试
- `Event`：已经发生的事实
- `Checkpoint`：恢复执行所需的最小状态
- `Trace`：用于诊断的观测记录

典型 Run 状态：

```
queued → running → waiting_approval
              ↘ failed
              ↘ cancelled
              ↘ completed
```

状态迁移必须由代码约束，不能允许 `completed → running` 之类的非法回退。

### 2. 数据库与事务

重点不是会写 SQL，而是理解：

- 原子事务
- 唯一约束
- 行锁、乐观锁、版本号
- WAL
- 数据库崩溃恢复
- Inbox/Outbox Pattern
- Schema 演进

典型要求是：保存 Tool Result、推进 Step、写出进度事件，最好处于同一事务中。

### 3. 并发与分布式系统

需要理解：

- 单 Session 串行、多 Session 并发
- Lease 租约与心跳
- Fencing Token 防止旧 Worker“复活”
- 至少一次投递
- 幂等消费
- 重试与指数退避
- 背压、公平调度

“恰好执行一次”通常无法端到端保证。工程上通常实现：

> 至少投递一次 + Tool 幂等键 + 唯一约束 + 结果复用。

### 4. 进程与网络

包括：

- 进程退出、信号、中止传播
- 超时与资源释放
- HTTP/SSE/WebSocket 生命周期
- 游标、断线补读
- 客户端重复事件和乱序处理

### 5. Agent 特有知识

普通任务队列之外，还要处理：

- LLM 输出不确定性
- Tool Call/Result 必须协议配对
- 流式文本只生成了一半
- Context Snapshot 与原始历史的区别
- 恢复时是否重新调用模型
- 重试带来的 Token 成本和结果漂移

## 二、常见技术方案

### 方案 A：单进程 + SQLite

```
CLI/API → Session Coordinator → AgentLoop
                       ↓
              SQLite Run/Step/Event
```

适合学习和单机产品。实现简单，但进程隔离、横向扩展和多 Worker 调度较弱。

### 方案 B：数据库任务队列

```
API → runs/inbox → Worker Lease → Agent/Tool
                         ↓
                checkpoint + outbox
```

PostgreSQL 配合 `FOR UPDATE SKIP LOCKED`、Lease、Outbox，是常见的自建服务方案。

### 方案 C：成熟工作流引擎

例如 Temporal、Restate、Durable Functions。

它们提供持久化定时器、重试、恢复和任务编排，但学习成本高，而且 Agent 的 Context、Tool 协议、权限仍需自己建模。

## 三、最难且最容易踩坑的地方

### 1. Tool 副作用的“不确定窗口”

```
Tool 已完成支付/写文件
→ 进程在保存 Tool Result 前崩溃
→ 重启后不知道是否应该重试
```

这是核心难题。必须依赖幂等键、外部查询或人工确认，Checkpoint 本身解决不了。

### 2. Lease 过期不代表旧 Worker 已死亡

旧 Worker 卡顿后恢复，新 Worker也已接管，两者可能同时写入。仅有过期时间不够，还需要递增的 Fencing Token。

### 3. 把 Trace 当作恢复日志

Trace 面向诊断，可能采样、脱敏、缺字段；恢复日志必须完整、稳定、可校验。两者可以关联，但不能天然共用。

### 4. 把“重放”理解为重新执行

- UI 回放：重新读取历史事件
- 状态恢复：从 Checkpoint 继续
- 确定性重放：重新执行历史代码得到相同状态

三者完全不同。Agent/LLM 通常不适合直接确定性重放。

### 5. 取消和超时不等于副作用停止

`AbortSignal` 只能表达取消意图。数据库写入、外部 API 或子进程可能已经完成，需要明确“取消后结果是否接纳”。

### 6. 审批恢复时上下文已经过期

用户批准后，目标文件、页面版本、权限或参数可能变化，因此不能直接执行旧动作，必须重新校验前置条件。

### 7. 状态过多、事件过细

一开始就做完整 Event Sourcing，复杂度会快速失控。通常只持久化恢复必需状态，Trace 保存诊断细节。

## 判断模块是否真正成立

不是看有没有 `queued/running` 字段，而是看能否通过这些故障实验：

1. 模型完成后、结果落库前杀进程。
2. Tool 产生副作用后杀进程。
3. Lease 过期后旧 Worker 恢复。
4. 审批等待数小时后再继续。
5. 客户端断线后按游标补齐事件。
6. 重试不会重复写文件、发消息或扣款。

后续学习主线应围绕这些失败实验展开，而不是先堆状态字段。这个全景划分也遵循了 `zoom-out` 的模块与调用者视角。


# 建立心智 - 可恢复运行时


你不需要先变成后端专家。先建立一个核心心智：

> 前端习惯关注“页面当前是什么状态”；
> 可恢复运行时关注“进程随时会死，我还能否证明任务执行到了哪里”。

可以先把 Agent Runtime 理解成：

```
Redux 状态机
+ 持久化任务队列
+ 防重复提交
+ 可恢复的异步流程
+ SSE 进度同步
```

## 一、先区分三种状态

|状态|前端类比|特点|
|---|---|---|
|UI 状态|React State|刷新就可能丢失|
|进程状态|Node 内存变量|服务重启就丢失|
|持久化状态|数据库|重启后仍可恢复|

例如：

```
页面显示 running
≠ Node 进程仍在执行
≠ 数据库确认任务处于 running
```

数据库中的持久化状态才是恢复依据，页面只是它的投影。

## 二、先掌握八个基础概念

### 1. 进程

Node 服务也是一个进程，可能因为部署、崩溃、OOM、机器重启而消失。

```
// 中文注释：只存在内存中，进程退出后任务全部丢失
const runningTasks = new Map();
```

因此，长任务不能只依赖 Promise、变量或定时器保存进度。

### 2. 状态机

可以把它类比为 `useReducer`：

```
queued --START--> running
running --WAIT_APPROVAL--> waiting_approval
running --SUCCEED--> completed
running --FAIL--> failed
```

区别是：后端状态机的每次迁移必须持久化，并拒绝非法迁移。

### 3. 事务 Transaction

事务表达：

> 一组数据库修改要么全部成功，要么全部失败。

例如 Tool 完成后，需要一起完成：

```
保存 Tool Result
推进 Step 状态
写入 completed 事件
```

如果只成功其中一部分，重启后就可能无法判断真实状态。

不要把事务简单理解为 React 批量更新：React batching 不持久，也不保证崩溃一致性。

### 4. 幂等 Idempotency

前端最熟悉的场景是重复点击提交。

```
第一次请求已成功
→ 返回途中断网
→ 用户再次提交
```

服务端不能只看“有没有收到第二次请求”，而要根据 `idempotencyKey` 判断它是不是同一次业务操作。

Agent Tool 也是一样：

```
runId + stepId + toolCallId
```

相同幂等键再次执行时，应返回第一次结果，而不是再次发消息、写文件或扣款。

### 5. 队列 Queue

可以把它类比为“可持久化的事件循环任务列表”：

```
用户提交任务 → Inbox → Worker 领取 → 执行
```

但它和浏览器事件循环不同：

- 任务重启后仍存在
- 可能有多个 Worker 抢任务
- 消息可能重复投递
- 执行顺序不一定天然可靠

### 6. Lease 租约

Lease 是 Worker 对任务的“限时占有权”：

```
Worker A 领取任务
→ 每隔几秒续租
→ 长时间没续租
→ Worker B 接管
```

它类似分布式锁，但会过期。难点是 A 不一定真的死亡，所以还需要版本号阻止旧 Worker 继续写入。

### 7. Event Log 与 Cursor

前端可以类比 Redux Action：

```
101 run.started
102 model.completed
103 tool.started
104 approval.required
```

Cursor 就是“客户端已经看到 103”。

断线重连后请求：

```
请返回 sequence > 103 的事件
```

这比“重新获取当前 running 状态”更完整，因为页面还能知道中间发生过什么。

### 8. Checkpoint

Checkpoint 类似把复杂流程的 Reducer State 保存下来：

```
// 中文注释：恢复执行所需的最小状态
{
  currentStep: 3,
  completedToolCalls: ["call-1", "call-2"],
  contextSnapshotId: "ctx-8",
  waitingApprovalId: null
}
```

它不是完整日志，也不是 Trace，而是为了继续执行。

## 三、最关键的失败心智

前端常假设一次请求只有成功或失败，分布式系统实际上还有第三种状态：

```
成功
失败
不知道是否成功
```

例如：

```
Agent 调用“发送报告”
→ 对方已经发送成功
→ 本进程在保存结果前崩溃
```

重启后不能直接判定失败，也不能盲目重试。这种“不确定状态”正是幂等键、查询外部状态和人工确认存在的原因。

## 当前先记住一条主链

```
用户请求
→ 持久化 Inbox
→ 状态机推进
→ Worker 持 Lease 执行
→ Tool 使用幂等键
→ 事务保存 Result + Event + Checkpoint
→ SSE 按 Cursor 推送
→ 崩溃后重新领取并恢复
```

下一步只需要深入第一个知识点：**为什么“HTTP 请求结束”和“业务操作完成”不是同一件事**。理解它以后，事务、幂等、重试、Checkpoint 都会自然串起来。