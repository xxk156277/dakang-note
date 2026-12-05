**结论：OpenCode 的多 Agent Orchestration，核心是“主 Agent 通过 `task` 委派 → 子 Session 独立运行 → 结果回到主 Agent 循环”。任务怎么拆、交给谁、下一步做什么，主要由模型决定；代码负责权限、执行、状态和结果回传。**


```mermaid
flowchart LR
%% 默认前台委派：子任务完成后，父模型读取结果并继续决策
A["主 Session<br/>模型决定委派"] -->|"调用 task"| B["TaskTool<br/>权限与深度检查"]
B --> C["创建或复用<br/>子 Session"]
C --> D["BackgroundJob<br/>运行子 Agent 循环"]
D -->|"最终文本或错误"| E["父 Session<br/>保存工具结果"]
E -->|"进入下一轮上下文"| A
```
# 面试问答

### openCode有哪些角色
压缩、取名和工作摘要等隐藏系统角色。

### openCode有哪些内置subAgent

 `general` 负责通用复杂任务
 `explore` 负责代码调查

### openCode 是如何编排SubAgent的

父子 Agent 采用的是模型驱动的主从编排：
模型负责任务拆分和角色选择，程序负责权限检查、执行和结果回传

 **父 Agent 决定怎么委派**
 主模型根据子 Agent 的职责描述，判断哪些工作适合交出去，再调用 `task` 工具（ 子 Agent 的名字和职责会放进 `task` 工具说明，主模型通过 `subagent_type` 选择角色），指定子 Agent 类型和任务内容。拆分方式和执行顺序主要由模型决定。

 **运行时创建并执行子任务**
 `TaskTool` 先检查权限和委派深度，再创建关联父会话的子 Session。子 Agent 在自己的上下文里运行完整的“模型 → 工具 → 结果”循环。这里隔离的是会话历史，默认仍共享文件工作区，所以并行修改需要划清文件职责。
 
**结果回到父 Agent，驱动下一步**
 默认前台委派会等待子任务完成，再把结果作为工具输出放回父会话，父模型据此汇总、继续修改或安排验证。实验性后台模式则先返回运行状态，完成后再把结果注入父会话。子任务返回结果，并不意味着需求已经验收，父 Agent 仍需要检查实际改动和验证证据。

### 怎么处理父子Agent的权限、工具

父 Agent 委派任务时，先检查 `task` 权限；子 Agent 的能力由**子 Agent 自身权限与子 Session 权限组合**决定。创建子 Session 时，会保留父 Session 的 deny 和外部目录规则，但不会完整复制父 Agent 的权限。

工具控制分两个阶段：**调用模型前，隐藏全面禁止的工具；实际执行时，Read、Shell 等具体工具再检查本次操作权限**，按 `allow / ask / deny` 处理。子 Agent 未显式配置时，还会默认限制 `task`、`todowrite`。

### **上下文怎么隔离？**

每个子 Agent 创建独立的 `sessionID`，模型循环只读取这个 Session 的历史。父 Agent 通过任务 `prompt` 传递必要信息，**不会自动复制父会话的完整历史**；子 Agent 再结合自己的角色提示、项目规则和工具定义工作。

这里隔离的是对话上下文，默认仍共享文件工作区，因此两个子 Agent 同时修改同一个文件，依然可能冲突。

### 父子Agent如何通信？

通信由同一服务内的任务调用和会话消息完成：
**父 Agent 把任务作为子会话输入，子 Agent 完成后，把最终文本或错误作为父会话的工具结果返回**。父模型下一轮读取这个结果，再决定后续操作；子 Agent 的完整执行历史保留在子 Session。



# 细节展开

1. **主模型负责拆任务、选 Agent**
    
    OpenCode 把可用子 Agent 的“名字＋职责描述”追加到 `task` 工具说明中。主模型看到这些信息后，填写 `subagent_type` 和任务 `prompt`。
    
    因此，这条链的路由依赖模型理解职责描述。源码中的关键位置是 [ToolRegistry.describeTask (line 265)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/registry.ts:265)。官方也将角色分为主 Agent 和子 Agent：[Agents 文档](https://opencode.ai/docs/agents/)。
    
2. **TaskTool 把模型的决定变成受约束的执行**
    
    收到调用后，`TaskTool` 检查目标 Agent、委派权限和递归深度，再创建带 `parentID` 的子 Session。
    
    默认 `subagent_depth = 1`：主会话可以委派一层，子会话默认不能继续创建孙会话。子 Agent 使用自己的权限，并保留父 Session 的 deny、外部目录规则；它不会完整继承父 Agent 的所有限制。见 [深度与委派检查 (line 104)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:104)、[子会话权限组合 (line 18)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/agent/subagent-permissions.ts:18)。
    
3. **子 Agent 运行自己的完整 Agent Loop**
    
    新子 Session 有自己的消息历史。父模型写出的任务 `prompt` 被作为子会话输入，随后调用子会话的 `SessionPrompt.prompt()`，继续执行“模型 → 工具 → 结果 → 下一轮”。
    
    子 Agent 可以配置自己的模型；没有配置时，采用父调用的模型。它不是只生成一次回答，而是可以完成多轮工具操作。见 [子任务运行入口 (line 181)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:181)。
    
4. **BackgroundJob 管运行，前台／后台决定父 Agent 是否等待**
    
    |执行方式|父 Agent 的行为|
    |---|---|
    |默认前台|等子任务完成，再读取结果继续|
    |同轮多个前台 Task|可以并发执行，父模型下一轮读取返回结果|
    |实验性后台|立即拿到 running；完成后向父 Session 注入一条合成消息，触发后续处理|
    
    **前台 Task 内部也使用 BackgroundJob。**“前台”表示调用方等待结果；后台模式需要实验开关。见 [启动与等待逻辑 (line 284)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:284)、[后台结果注入 (line 227)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:227)。
    
    `task_id` 则用于继续已有子会话。任务仍在运行时，追加工作会排在前一段之后执行。
    
5. **结果回传后，主模型再次决定下一步**
    
    子任务返回最终文本，错误也会回传。父会话把它保存为工具结果，下一轮重新装载历史，主模型据此决定继续委派、自己修改代码，还是回复用户。见 [工具结果保存 (line 160)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/processor.ts:160)、[主循环重新读取历史 (line 1088)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/prompt.ts:1088)。
    

有三个边界会直接影响你对这套编排能力的判断：

- **依赖关系主要由模型安排。**这条 Session/Task 链没有预先定义任务 DAG；“先调查，再修改，再验证”通常通过多轮决策形成。Todo 保存检查清单，本身不调度任务。
- **会话隔离不等于文件隔离。**子 Session 默认沿用当前目录，没有自动创建独立 Git worktree。两个子 Agent 仍可能修改同一个文件。见 [Session.create (line 667)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/session.ts:667)。
- **运行任务没有自动重启恢复保证。**BackgroundJob 使用进程内注册表；会话历史可以持久化，但进程重启后不会自动恢复原作业。见 [BackgroundJob 的持久化边界 (line 113)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/core/src/background-job.ts:113)。