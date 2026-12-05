
`SessionRunner`  是 Agent Runtime 的总调度器。

它负责：
1. 读取 Session、Agent、Model 和系统上下文。
2. 提升 `steer`、`queue` 用户输入。
3. 从数据库读取当前有效历史。
4. 把内部消息转换成模型协议消息。
5. 判断是否需要压缩。
6. 调用模型并持续保存流式事件。
7. 执行 Tool，等待 Tool Result 落库。
8. 决定是否开启下一次 Provider Turn。

源码入口是 [llm.ts (line 173)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/runner/llm.ts:173)。

它内部大致有两层循环：

```
外层循环：处理 queue 中等待执行的新任务
  内层循环：完成当前任务需要的多个模型 Turn
              模型 → Tool → Tool Result → 再次调用模型
```

所以 Runner 更接近：

```
Agent 的事件循环 + 调度器 + 状态恢复协调器
```

而不是简单的：

```
while (...) {
  callLLM();
}
```


结论：OpenCode 的两层循环分别解决两个不同问题：

- **内层循环**：把“一个正在处理的任务”做完，负责 `LLM → Tool → ToolResult → LLM` 的连续推理，以及中途接收 `steer`。
- **外层循环**：任务结束后，依次启动用户排队的 `queue` 任务。

你选中的“Runner 是 Agent Runtime 总调度器”是正确的；更准确地说，它负责把一个 Session 中已经持久化的待办输入持续“排空”，源码称为 `drain Session`。注释 1

## 一、先区分三个执行范围

|范围|含义|
|---|---|
|Provider Turn|一次模型请求、流式响应以及本次产生的 Tool 执行|
|当前任务|多个 Provider Turn，直到模型不再调用工具|
|Runner Drain|处理当前任务，并继续处理所有已排队任务，直到 Session 暂时无事可做|

例如：

```
用户：检查 package.json 并告诉我依赖问题
```

可能产生三个 Provider Turn：

```
Turn 1：模型调用 read_file
Turn 2：模型根据文件内容调用 search_files
Turn 3：模型输出最终结论
```

这三个 Turn 都属于内层循环中的同一个任务。

## 二、两层循环全景图

```mermaid
flowchart TD
    A[Coordinator 获得当前 Session 执行权] --> B[检查待处理 steer 和 queue]
    B --> C{存在工作或强制运行?}
    C -->|否| Z[Runner 结束]
    C -->|是| O[进入外层循环<br/>开始一个任务]

    O --> I[初始化内层循环<br/>step = 1]
    I --> P[提升本轮输入<br/>steer 或一个 queue]
    P --> H[读取历史并组装 Model Context]
    H --> M[执行一个 Provider Turn]

    M --> T{模型调用 Tool?}
    T -->|是| X[执行 Tool 并持久化 ToolResult]
    X --> S{存在 Tool 后续推理<br/>或新的 steer?}
    T -->|否| S

    S -->|是| N[step + 1]
    N --> P

    S -->|否| Q{还有 queue 输入?}
    Q -->|是| O
    Q -->|否| Z
```

真实循环位于 [llm.ts (line 392)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/runner/llm.ts:392)。

## 三、内层循环：完成当前任务

对应代码可以简化为：

```
// 当前任务默认至少执行一个 Provider Turn。
let needsContinuation = true;
let step = 1;

while (needsContinuation) {
  // 调用一次模型，并等待这一轮的 Tool 全部结算。
  const result = await runTurn(sessionID, promotion, step);

  // 模型调用了 Tool 时，需要把 ToolResult 再交给模型。
  needsContinuation = result.needsContinuation;
  step = result.step + 1;

  // 后续安全边界优先检查用户的新 steer 输入。
  promotion = "steer";

  // 即使模型没有调用 Tool，也要检查用户是否中途修改了要求。
  if (!needsContinuation) {
    needsContinuation = await hasPendingSteer();
  }
}
```

### `needsContinuation` 为什么会变成 true？

主要有两种情况。

#### 情况一：模型调用了 Tool

```
模型：调用 read_file
Runner：执行 read_file
Runner：保存 ToolResult
```

任务还没有结束，因为模型必须看到文件内容才能得出结论：

```
下一次内层循环：
ToolResult → Model → 最终回答或继续调用 Tool
```

在真实实现里，模型产生本地 Tool Call 时会设置：

```
needsContinuation = true
```

见 [llm.ts (line 252)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/runner/llm.ts:252)。

#### 情况二：出现新的 `steer`

假设模型刚读完文件，用户补充：

```
不要修改文件，只分析问题。
```

该输入以 `steer` 方式持久化。当前 Provider Turn 和已经开始的 Tool 会先完成结算；到下一个安全边界，Runner 把 `steer` 提升成正式 User Message，然后重新调用模型。

````
```mermaid
sequenceDiagram
    participant U as 用户
    participant R as Runner
    participant M as 模型
    participant T as Tool
    participant D as Session 数据库

    R->>M: 分析并处理问题
    M->>R: Tool Call read_file
    R->>T: 执行 read_file
    U->>D: 保存 steer 输入
    T-->>R: 返回文件内容
    R->>D: 保存 ToolResult
    R->>D: 提升 steer 为 User Message
    R->>M: ToolResult + 新用户要求
    M-->>R: 按新要求继续
```
````

注意：`steer` 不是立刻把新文字插进正在进行的模型请求，也不一定强制杀死当前 Tool，而是在安全的下一次 Provider Turn 生效。

如果成功提升了新输入，OpenCode 会把 `step` 重置为 `1`，给修改后的任务重新计算执行步数。[llm.ts (line 186)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/runner/llm.ts:186)

## 四、外层循环：处理排队任务

外层循环只在当前任务真正稳定后检查 `queue`：

```
while (shouldRun) {
  // 内层循环负责把当前任务处理到稳定状态。
  await finishCurrentTask();

  // 当前任务结束后，再检查排队任务。
  shouldRun = await hasPendingQueue();

  // 每轮外层循环只提升最早的一个 queue。
  promotion = shouldRun ? "queue" : undefined;
}
```

假设用户依次输入：

```
任务 A：分析代码
queue B：分析结束后生成测试方案
queue C：最后整理总结
```

执行顺序是：

```
外层第 1 轮
└── 内层：完成任务 A 的多个 Model/Tool Turn

外层第 2 轮
└── 提升 queue B
    └── 内层：完成测试方案

外层第 3 轮
└── 提升 queue C
    └── 内层：完成总结
```

`queue` 每次只提升最早的一条，保证多个独立任务按进入顺序执行。[input.ts (line 256)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/input.ts:256)

## 五、`steer` 和 `queue` 的本质区别

```
steer：改变当前任务
queue：等待当前任务结束，再创建下一项任务
```

|用户输入|类型|进入哪层|
|---|---|---|
|“不要修改，只分析”|steer|当前内层循环的下一安全边界|
|“换成方案 B”|steer|当前内层循环|
|“完成后再生成测试”|queue|下一轮外层循环|
|“最后帮我写总结”|queue|后续外层循环|

如果同时存在 `steer` 和 `queue`：

```
当前 Tool 先结算
→ steer 优先进入内层循环
→ 当前任务稳定
→ 外层循环再处理 queue
```

## 六、循环外还有一个 Coordinator

如果用户连续点击执行，不能启动两个 Runner 同时修改同一个 Session。

所以 Runner 外面还有 `SessionRunCoordinator`：

````
```mermaid
flowchart LR
    A[resume 调用 1] --> C[Coordinator]
    B[resume 调用 2] --> C
    D[新 Prompt wake] --> C

    C --> R[当前 Session 唯一 Runner]
    C --> W[合并为一次 pendingWake]
```
````

它保证：

- 同一个 Session 同时只有一个本地 Runner；
- 重复 `resume` 加入当前执行，而不是新建竞争循环；
- 运行期间的新 `wake` 合并成一次后续执行；
- 不同 Session 仍然可以并行。

见 [run-coordinator.ts (line 24)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/session/run-coordinator.ts:24)。

因此完整结构是：

```
Coordinator：防止同一 Session 并发执行
    ↓
Runner 外层循环：按顺序排空 queue
    ↓
Runner 内层循环：完成当前任务的 Model/Tool 链和 steer
    ↓
runTurn：完成一次 Provider Turn 及其 Tool 结算
```

### 理解题

当前 `read_file` Tool 正在执行时，用户先发送：

```
steer：不要继续修改，只解释原因
```

随后又发送：

```
queue：解释完成后，再给我测试方案
```

请你描述：当前 Tool、`steer`、原方案下一次 Tool、`queue` 四者应该以什么顺序处理？为什么？