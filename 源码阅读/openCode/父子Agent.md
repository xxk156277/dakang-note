
父 Agent 通过 `task` 工具发起子 Agent。
OpenCode 为子 Agent 创建一个带 `parentID` 的独立 Session，把委派任务作为它的第一条输入
；子 Agent 独立运行，再把结果作为父 Agent 的工具结果返回。
**对话上下文按 Session 隔离，工作目录和文件不隔离，权限也不是简单地继承父 Agent。**【源码确认】[TaskTool (line 81)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:81)、[Session.create (line 667)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/session.ts:667)

### 1. 父子 Agent 如何启动

用户先在一个 Session 中与主 Agent（通常是 `build`）对话。模型需要委派时，调用已注册的 `task` 工具，传入 `description`、`prompt` 和 `subagent_type`；也可以由指向子 Agent 的命令生成 `subtask`，最终走同一个 `TaskTool`。【源码确认】[工具注册 (line 209)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/registry.ts:209)、[命令转 subtask (line 1439)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/prompt.ts:1439)

```
// 中文注释：这是父 Agent 发出的示意性工具调用，不是用户需要手写的应用代码。
task({
  description: "调查缓存问题",
  prompt: "检查缓存键生成路径，给出原因和证据",
  subagent_type: "explore",
})
```

执行顺序是：检查嵌套深度和 `task` 权限 → 找到目标 Agent 配置 → 创建子 Session（`parentID` 指向父 Session）→ 将 `prompt` 送入子 Session 的 `SessionPrompt.prompt`。默认最多允许一层子 Agent；可通过 `subagent_depth` 调整。【源码确认】[深度、权限与创建 (line 96)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:96)、[子任务启动 (line 200)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:200)

```mermaid
flowchart LR
    %% 中文注释：实线表示一次默认的前台委派与结果回传。
    U[用户] --> P[父 Session 的 Agent 循环]
    P --> T[调用 task 工具]
    T --> G[深度与权限检查]
    G --> C[创建子 Session<br/>parentID 指向父 Session]
    C --> A[子 Agent 独立运行]
    A --> R[子 Agent 最终文本]
    R --> O[父 Session 的 task 工具结果]
    O --> P
    A <--> F[同一工作目录中的文件]
    P <--> F
```

### 2. 父子权限如何决定

【源码确认】有两次需要区分的检查：

- **能否委派**：父 Agent 调用 `task` 时，按目标 `subagent_type` 检查 `task` 权限；规则可为 `allow`、`ask` 或 `deny`。`ask` 会发出权限请求并等待人工答复。[TaskTool 权限请求 (line 119)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:119)、[人工答复机制 (line 67)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/permission/index.ts:67)
- **子 Agent 能做什么**：运行子会话时，使用**目标 Agent 自己的权限规则 + 子 Session 的权限规则**。新建子 Session 时，OpenCode 从父 **Session** 带入拒绝规则及 `external_directory` 规则；父 **Agent** 的其余限制不会整体复制过去。默认还限制子 Agent 使用 `task`、`todowrite`，除非目标 Agent 自身配置了对应规则。[权限推导 (line 14)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/agent/subagent-permissions.ts:14)、[实际合成 (line 81)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/tools.ts:81)

因此，**“父 Agent 不能编辑，所以它启动的所有子 Agent 也不能编辑”并不成立**。例如 `plan` Agent 的编辑限制属于它自己的规则；若它被允许委派某个可编辑的自定义子 Agent，该限制不会仅因父子关系自动传递。父 Session 明确设置的拒绝规则则会进入新子 Session。【运行验证】对应权限测试通过。[权限测试 (line 29)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/test/agent/plan-mode-subagent-bypass.test.ts:29)

### 3. 上下文隔离到什么程度

| 对象                | 父子关系                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------ |
| **消息历史<br>模型上下文** | 分开。<br>子 Agent 读取自己 Session 的消息；父 Session 的完整对话不会自动复制进去。<br>父 Agent 需要把必要背景写进委派的 `prompt`。 |
| **Agent 配置**      | 子 Agent 使用指定类型的提示词、模型配置和权限；<br>没有单独指定模型时，调用路径会采用父轮次的模型。                                    |
| **工作目录<br>仓库文件**  | 共享。<br>同一个 `InstanceState` 的 `directory/worktree` 用于创建子 Session；<br>父子读写同一批文件，可能相互影响。      |

这些是【源码确认】的边界：[按 Session 读取消息 (line 578)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/message-v2.ts:578)、[选择 Agent 并构造模型输入 (line 1170)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/prompt.ts:1170)、[沿用工作目录 (line 675)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/session.ts:675)、[模型选择 (line 181)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:181)。

**设计推断：**这种隔离主要用于控制模型看到的对话长度和角色职责；它不是独立 Git worktree、文件锁或操作系统沙箱。两个 Agent 同时改同一文件，仍可能冲突。

### 4. 父子如何通信、如何继续任务

- **默认前台模式**：父 Agent 等待子 Agent 完成。`TaskTool` 取子 Agent 最后生成的文本，封装成父 Session 的 `task` 工具结果；子 Agent 的逐条消息和工具调用仍留在子 Session，不会整段并入父模型上下文。【源码确认】[提取结果 (line 200)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:200)、[等待并返回 (line 321)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:321)
- **后台模式**：设置 `background: true` 后，工具先返回运行中的任务 ID；完成后通过一条合成消息把结果注入父 Session，触发父 Agent 继续。此模式需要开启 `OPENCODE_EXPERIMENTAL_BACKGROUND_SUBAGENTS=true`。【源码确认】[开关 (line 96)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:96)、[完成后注入 (line 227)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:227)
- **继续同一子任务**：后续调用传 `task_id`，可复用已有子 Session，使子 Agent 接着自己的历史工作。【源码确认】[复用逻辑 (line 136)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:136)

有两个容易忽略的边界：后台任务的运行登记是**进程内状态**，不能据此推断重启后会自动恢复；并且 `task_id` 指向已有 Session 时，`TaskTool` 不走“新建子 Session 并重新推导权限”的分支。【源码确认】[后台登记实现 (line 113)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/background-job.ts:113)、[复用分支 (line 136)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:136)。当前源码阅读不足以把复用路径概括为完整的安全边界。

【运行验证】本次运行了 `task` 工具及子 Agent 权限的针对性测试，**27 个通过、0 个失败**；它验证这些代码路径，不代表已做完整的真实模型并发或进程重启测试。

用一个问题检验这条链：**为什么父子 Agent 的消息历史互不相见，却仍可能同时修改同一个文件？**关键在于 Session 隔离的是对话状态，创建子 Session 时并没有创建独立工作目录。