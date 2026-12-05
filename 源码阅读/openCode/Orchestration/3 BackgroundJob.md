
| 执行方式        | 父 Agent 的行为                                |
| ----------- | ------------------------------------------ |
| 默认前台        | 等子任务完成，再读取结果继续                             |
| 同轮多个前台 Task | 可以并发执行，父模型下一轮读取返回结果                        |
| 实验性后台       | 立即拿到 running；完成后向父 Session 注入一条合成消息，触发后续处理 |

**前台 Task 内部也使用 BackgroundJob。**“前台”表示调用方等待结果；后台模式需要实验开关。见 [启动与等待逻辑 (line 284)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:284)、[后台结果注入 (line 227)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:227)。

`task_id` 则用于继续已有子会话。任务仍在运行时，追加工作会排在前一段之后执行。


**先抓住一个关键区别：
`start()` 负责让子任务开始运行
`wait()` 负责让调用方等到结果**

所以，“前台／后台”决定的是**父 Agent 什么时候拿到这次工具调用的返回值**：
- 前台：子任务完成后，返回结果。
- 后台：子任务启动后，立即返回 `running`；真正的结果稍后送回父会话。

### **1. 先分清三个对象**

假设父 Agent 把“调查登录失败原因”交给子 Agent：

| 对象              | 保存或负责什么                         |
| --------------- | ------------------------------- |
| 子 Session       | 子 Agent 的对话历史：任务、模型回答、工具调用、工具结果 |
| BackgroundJob   | 这次执行的状态：运行中、完成、失败、取消，以及完成信号     |
| 父会话中的 Task 工具调用 | 记录父 Agent 委派了什么，以及此次调用返回了什么     |

**子 Session 是“这位子 Agent 的会话”，Job 是“它现在正在执行的这一次工作”。** 当前实现使用子 Session ID 作为 Job ID。

### **2. 创建新任务的主路径，可以翻译成下面的伪代码**

```js
// 伪代码：表达新建任务的正常路径，稍后补充续接和前台转后台。
async function executeTask(params, parentSession) {
  // 检查委派权限、递归深度和后台功能开关。
  checkPermissionAndDepth(params, parentSession);

  // 创建子会话，保存它与父会话的关系。
  const childSession = createSession({
    parentID: parentSession.id,
    agent: params.subagent_type,
  });

  // 注册并启动任务：这里返回启动信息，不等待子 Agent 做完。
  const job = BackgroundJob.start({
    id: childSession.id,
    run: () => runChildAgent(childSession, params.prompt),
  });

  if (params.background === true) {
    // 异步等待完成，并在完成后把结果送入父会话。
    void notifyParentWhenFinished(job.id, parentSession.id);

    // 这次 Task 工具调用现在就返回，父 Agent 可以继续。
    return { task_id: childSession.id, state: "running" };
  }

  // 默认前台：当前工具调用在这里等待子任务结束。
  const result = await BackgroundJob.wait(job.id);

  // 子任务失败或取消时，把失败传给父会话的工具调用。
  if (result.status === "error") throw result.error;
  if (result.status === "cancelled") throw "任务已取消";

  // 子任务完成后，当前工具调用才返回真正的结果。
  return {
    task_id: childSession.id,
    state: "completed",
    output: result.output,
  };
}
```

这里的 `runChildAgent()` 也不是“请求模型一次”：

```js
// 伪代码：在子会话里运行完整的 Agent 循环。
async function runChildAgent(childSession, taskPrompt) {
  // 把委派任务作为子会话的新输入。
  const result = await promptSession(childSession.id, taskPrompt);

  // promptSession 内部可以进行多轮：模型 → 工具 → 结果 → 模型。
  checkChildErrors(result);

  // 当前 Task 实现提取最终返回消息中的最后一个文本片段。
  return getLastText(result);
}
```

因此，`start()` 启动的是**一个完整的子 Agent 执行过程**。见 [Task 的启动与等待 (line 284)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:284)。

### **3. 用流程图看前台和后台的分叉**


```mermaid
flowchart TD
    %% 子任务的执行与父工具调用的返回，是两条相互关联的路径。
    A["父 Agent 调用 task"] --> B["创建子 Session"]
    B --> C["BackgroundJob.start<br/>启动任务并返回启动信息"]

    C --> D["子 Agent 运行<br/>模型、工具、多轮处理"]
    D --> E["子任务完成或失败<br/>保存结果并发出完成信号"]

    C --> F{"要求后台运行？"}
    F -->|"否：默认前台"| G["Task 工具调用等待完成信号"]
    E --> G
    G --> H["返回结果或错误<br/>父模型下一轮读取"]

    F -->|"是"| I["Task 立即返回 running"]
    I --> J["父 Agent 可以继续其他工作"]
    F -->|"同时注册完成通知"| K["通知逻辑等待完成信号"]
    E --> K
    K --> L["向父 Session 送入合成消息"]
    L --> M["父会话继续处理结果"]
```

拿“子任务需要 20 秒”举例：

| 时间       | 前台                 | 后台                      |
| -------- | ------------------ | ----------------------- |
| 第 0 秒    | 启动子任务，Task 等待      | 启动子任务，Task 返回 `running` |
| 第 1～19 秒 | 父模型尚未拿到此次 Task 的结果 | 父模型可以处理其他工作             |
| 第 20 秒   | Task 返回调查结果        | 通知逻辑把调查结果送入父会话          |
|          |                    |                         |

**前台等待不会堵住整个进程。** 等待的是这个工具调用，其他子任务仍可以运行。

### **4. BackgroundJob 内部最重要的东西，是“完成信号”**

可以把它想成一个任务登记表：

```js
// 伪代码：所有 Job 登记在当前进程的内存中。
jobs = new Map();

// 伪代码：启动工作，但立即把任务句柄返回给调用方。
function start(id, run) {
  const job = {
    status: "running",
    done: createCompletionSignal(), // 所有等待者都等待这个信号。
  };

  jobs.set(id, job);

  // 另起异步执行路径，运行子 Agent。
  launchAsync(async () => {
    try {
      job.output = await run();
      job.status = "completed";
    } catch (error) {
      job.error = error;
      job.status = isCancellation(error) ? "cancelled" : "error";
    }

    // 无论成功、失败还是取消，都唤醒等待者。
    job.done.resolve(job);
  });

  return job;
}

// 伪代码：等待信号，不需要循环查询任务状态。
async function wait(id) {
  return await jobs.get(id).done.wait();
}
```

源码里的几个抽象，就可以这样理解：

| Effect 写法                        | 此处表达的意思          |
| -------------------------------- | ---------------- |
| `Deferred.make()`                | 创建一个完成信号         |
| `Deferred.await(done)`           | 等待信号             |
| `Deferred.succeed(done, result)` | 携带结果，唤醒等待者       |
| `Effect.forkIn(...)`             | 在指定生命周期范围内启动异步工作 |
| `SynchronizedRef.modify(...)`    | 原子地修改共享任务登记表     |
|                                  |                  |

`forkIn` 本身不表示创建 OS 进程或线程。这里主要是在同一进程内协调异步执行。见 [Job 启动 (line 202)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/background-job.ts:202)、[Job 等待 (line 292)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/background-job.ts:292)。

### **5. 后台完成通知，其实是再给父 Session 输入一条消息**

后台 Task 已经返回了 `running`，所以后续结果走另外一条路径：

```js
// 伪代码：启动后台 Task 时，注册这条异步通知逻辑。
async function notifyParentWhenFinished(jobID, parentSessionID) {
  // 等待任务完成，期间无需轮询。
  const result = await BackgroundJob.wait(jobID);

  // 当前实现通知完成或失败；取消不会走这条结果注入。
  if (!["completed", "error"].includes(result.status)) return;

  // 异步调用父会话的 prompt 路径，送入程序生成的消息。
  launchParentPrompt({
    sessionID: parentSessionID,
    parts: [{
      type: "text",
      synthetic: true, // 表示这是程序生成的消息。
      text: formatTaskResult(jobID, result),
    }],
  });
}
```

父模型之后看到的内容，概念上类似：

> 后台任务“调查登录失败原因”已完成。  
> 结果：刷新令牌过期，但前端没有触发重新登录。

这条消息进入父会话的输入路径，由父会话执行逻辑继续处理。**Job 完成和父模型处理完通知，是两个不同的完成时刻。** 见 [后台结果注入 (line 227)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:227)。

### **6. `task_id` 续接：复用会话，运行中的追加工作排队**

假设第一次委派是：

> 调查登录失败原因。

随后希望补充：

> 再检查刷新令牌逻辑。

使用已有 `task_id` 后，关键判断可以写成：

```js
// 伪代码：优先找到已有子会话；找不到则创建新会话。
const child = findSession(params.task_id) ?? createChildSession();

// 构造“向同一个子会话再提交一次任务”的执行动作。
const nextWork = () => runChildAgent(child, params.prompt);

// 若这个 Job 仍在运行，追加到它的执行队列。
if (BackgroundJob.extend(child.id, nextWork)) {
  // 追加调用立即返回，前一段结束后才开始这一段。
  return { task_id: child.id, state: "running" };
}

// 若没有运行中的 Job，则在这个会话上启动新的执行。
return startAndHandleResult(child, nextWork);
```

执行顺序是：

```
# 同一个 task_id：追加任务按顺序执行。
调查登录原因 ──完成──→ 检查刷新令牌 ──完成──→ 整个 Job 完成
```

所以，“追加上下文”在这里是**排队提交下一次 prompt**，不会直接改写子模型正在进行的那次请求。正常完成时，Job 保存最后一段工作的输出。见 [extend 的排队逻辑 (line 256)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/background-job.ts:256)。

### **7. 为什么多个前台 Task 仍能并行？**

因为每个工具调用可以先启动自己的工作，再分别等待：

```js
// 伪代码：同轮两个工具调用先各自启动，再等待它们的结果。
const taskA = executeTask(frontendInvestigation, parent);
const taskB = executeTask(backendInvestigation, parent);

// 两个任务同时运行，全部返回后父模型再继续。
const results = await Promise.all([taskA, taskB]);
```

如果 A 花 20 秒、B 花 10 秒，理想情况下约 20 秒收齐结果；前台不意味着 A 做完才开始 B。

实际源码还补了两个控制分支：

- **前台转后台**：前台同时等待“任务完成”和“转后台”两个信号。若先收到转后台信号，立即返回 `running`，子任务继续执行，不会重新启动。
- **取消与清理**：前台调用被中断时，取消子会话和 Job，并移除取消监听器。

阅读这一段时，可以按这个顺序追：**`start` 看工作何时启动 → `wait` 看调用方在哪里等待 → `notify` 看结果怎样回到父会话 → `extend` 看续接怎样排队。** Job 登记表在进程内，重启后不会自动恢复原执行；本轮没有验证真实模型运行表现。


