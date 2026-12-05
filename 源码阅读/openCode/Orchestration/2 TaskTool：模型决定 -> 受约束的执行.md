
**`TaskTool` 可以看成一个“子任务启动器”。
它接收主模型写好的任务 Prompt，找到子 Agent，创建或复用子会话，运行后把结果交回主模型。**

最容易混淆的是这三个东西：
1. `task.txt` 工具说明：教主模型怎样委派
2. 子 Agent 的角色 Prompt：规定子 Agent 的职责
3. `params.prompt`：告诉它这次具体做什么

```
// task.txt

- 委派后不要自己重复执行同一项工作。
- 新会话从全新上下文开始，任务提示必须详细。
- 明确要求子 Agent 编写代码，还是只做研究。
- 明确它最终需要返回什么，以及怎样验证结果。
- 收到结果后，再向用户总结。
```

以下是当前源码确认的逻辑。伪代码省略 Effect、依赖注入和元数据细节，保留主要分支。

### **1. `TaskTool` 的伪代码**

```js
async function executeTask(params, ctx) {
  // 第一步：检查能不能委派
  检查后台功能是否启用(params.background)
  // 默认只允许一层子 Agent
  检查当前会话深度() 

  if (!ctx.跳过委派权限检查) {
    await 检查委派权限(params.subagent_type)
  }

  // 第二步：找到角色；不存在则报错
  const agent = 查找Agent(params.subagent_type)
  if (!agent) throw Error("指定的子 Agent 不存在")

  // 第三步：续接已有会话；找不到则创建新会话
  const existing = params.task_id
    ? 尝试读取会话(params.task_id)
    : undefined

  const child = existing ?? 创建子会话({
    parentID: ctx.sessionID,
    agent: agent.name,
    title: params.description,
    permission: 推导子会话权限(),
  })

  // 第四步：准备子任务；这里还没有调用模型
  const model = agent.model ?? 当前父模型
  const run = () => runChild(child, agent, model, params.prompt)

  // 同一个子任务仍在运行：把新任务排到它后面，立即返回
  if (追加到运行中的任务(child.id, run)) {
    return 包装结果(child.id, "running", "已追加任务上下文")
  }

  // 第五步：启动作业；前台和后台都经过这里
  const job = 启动作业({
    id: child.id,
    run,
    被中断时: () => 取消子会话(child.id),
    转为后台时: () => 注册完成通知(job.id),
  })

  // 后台模式：立即返回，完成后再向父会话发送结果
  if (params.background) {
    注册完成通知(job.id)
    return 包装结果(child.id, "running", 后台启动提示)
  }

  // 前台模式：等待完成，也允许中途转为后台
  注册父调用取消监听(() => 取消子会话(child.id))

  try {
    const result = await 等待任一事件(job完成, job转为后台)

    if (result.已转为后台)
      return 包装结果(child.id, "running", 后台启动提示)

    if (result.失败 || result.已取消)
      throw Error(result.错误说明)

    return 包装结果(child.id, "completed", result.文本)
  } finally {
    // 清理监听；当前执行被中断时，同时取消子会话和作业
    移除取消监听()
    if (当前执行被中断) 取消子会话及作业(child.id)
  }
}
```

其中真正调用子 Agent 的地方，可以压缩成下面几行：

```js
async function runChild(child, agent, model, taskPrompt) {
  // 把父模型填写的任务提示解析成子会话输入
  const parts = 解析任务提示(taskPrompt)

  // 进入子会话自己的 Agent Loop，可以执行多轮模型和工具调用
  const reply = await SessionPrompt.prompt({
    sessionID: child.id,
    agent: agent.name,
    model,
    parts,
  })

  // 子模型或最终返回中的工具出错，向父调用传播失败
  检查返回中的错误(reply)

  // TaskTool 提取最后一段文本，作为子任务结果
  return 最后一段文本(reply) ?? ""
}
```

对应源码：[TaskTool.execute (line 92)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:92)、[runTask (line 200)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:200)。

### **2. 调用后，关键数据怎样流动**

```mermaid
flowchart TD
    %% 展示任务提示进入子模型，以及两种结果回传方式
    A["主模型调用 task<br/>填写类型和任务 Prompt"] --> B["检查权限和深度"]
    B --> C["创建或复用子 Session"]
    C --> D["任务 Prompt 成为子会话输入"]
    D --> E["角色提示 + 项目上下文<br/>子模型开始工具循环"]
    E --> F["得到最终文本或错误"]
    F --> G{"父调用是否等待？"}
    G -->|"前台"| H["作为 task 工具结果返回"]
    G -->|"后台"| I["向父 Session 注入结果消息"]
    H --> J["主模型继续决策"]
    I --> J
```

新子会话**没有自动复制父会话的全部历史**。所以主模型必须在 `params.prompt` 中说明背景、任务范围和返回要求。提供 `task_id` 续接时，才会保留那个子会话已有的历史。

### **3. 子 Agent 实际收到什么 Prompt**

子模型的输入，可以这样理解：

```
// 这是提示拼接的简化表达，不是完整网络请求
系统提示 = (子Agent配置的角色Prompt ?? 当前模型的默认系统Prompt)
  + 环境信息
  + 项目指令
  + MCP说明
  + 技能说明

// 新建子会话时，具体任务从这里进入
用户消息 = params.prompt

// 后续轮次还会包含子会话自己的对话与工具结果
模型输入 = 系统提示 + 子会话历史 + 可用工具定义
```

注意这里是 **“角色 Prompt 或模型默认 Prompt”**，然后再加环境和项目上下文。
见 [系统提示拼接 (line 58)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/llm/request.ts:58)。

以 `explore` 为例，当前工作树中的角色 Prompt 已经是中文，核心内容是：

> 你是一名文件搜索专家，擅长对代码库进行全面、深入的导航和探索。  
> 使用 Glob 定位文件，使用 Grep 搜索内容，知道具体路径时使用 Read。  
> 根据调用方指定的搜索深度调整策略。  
> 最终回复中的文件路径必须使用绝对路径。  
> 不要创建文件，也不要执行会修改用户系统状态的 Bash 命令。  
> 清晰地汇报你的发现。

原文：[explore.txt (line 1)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/agent/prompt/explore.txt:1)。

**`params.prompt` 没有固定全文，它由主模型针对当前任务填写。
例如下面是一份说明性示例，并非实际调用日志：

```
【任务提示示例】
请调查登录状态失效后，前端如何跳转到登录页。

【范围】
只搜索和阅读源码，不修改文件。搜索深度为 medium。

【需要回答】
1. 哪个入口判断登录失效？
2. 从判断到跳转，经过哪些函数？
3. 有没有重复跳转或循环跳转的风险？

【返回要求】
返回调用链、关键文件的绝对路径及行号。
区分源码确认的事实和你的推断。
```

这段文字决定“这次查什么”；`explore` 的角色提示决定“用什么方式查”。

### **4. 已调用子 Agent 后，给主Agent发消息**

#### 前台：父流程等待，完成后再调用主模型

主Agent直接等待，subAgent最后返回完成结果或错误，时序图如下：

```mermaid
sequenceDiagram
    %% 前台任务：工具结果返回前，父循环等待该任务
    participant M as 主模型
    participant H as 宿主程序
    participant S as 子 Agent

    H->>M: 第1轮：问题＋task工具说明
    M-->>H: 调用 task，使用前台模式
    H->>S: 启动子任务
    Note over H: 等待子任务结果
    S->>S: 搜索、读文件、多轮模型调用
    S-->>H: 返回最终文本
    H->>M: 第2轮：带上task完成结果
    M-->>H: 根据结果继续工作或回复用户
```

这里的“等待”发生在**宿主程序**中。主模型第1轮已经输出了工具调用，宿主等结果后，才发起第2轮模型请求。

#### 后台：有两次回传，作用不同

```mermaid
sequenceDiagram
    %% 后台任务：先确认启动，稍后再发送真正的结果
    participant M as 主模型
    participant H as 宿主程序
    participant S as 子 Agent

    M-->>H: 调用 task，background=true
    H->>S: 启动子任务
    H->>M: 下一轮：任务已启动，不要轮询或重复工作
    Note over M,S: 主模型可处理其他任务，子Agent继续运行
    S-->>H: 子任务最终文本或错误
    H->>H: 向父会话写入一条完成通知
    H->>M: 后续模型调用：携带完成通知和结果
    M-->>H: 根据结果继续处理
```

**第一次：启动后返回工具结果**

返回告诉主模型：**现在可以继续做别的事，不需要等这里的结果。**

> `BACKGROUND_STARTED`：
> 任务正在后台执行，完成后自动通知。不要轮询、询问进度或重复执行它的工作。
> `BACKGROUND_UPDATED`：
> 已向正在运行的后台任务发送额外上下文。任务仍在后台执行，完成后会自动通知你。


**第二次：子任务完成后，向父会话添加新消息。**

宿主程序有一个等待任务结束的监听逻辑。它拿到结果后，调用父会话的 `prompt()`，写入：

> 后台任务已完成：调查登录链路  
> 子 Agent 的最终结果……

```js
// 后台：启动子任务，但这里不等待它完成
const job = 启动子Agent()

// 注册监听；这段逻辑会在任务结束后运行
监听任务结束(job, async result => {
  await 向父会话提交消息({
    synthetic: true,
    text: "后台任务已完成：" + result,
  })
})

// 当前 task 调用立即返回启动提示
return "任务正在后台执行，不要轮询或重复工作"
```

**3. 完成通知不会打断主模型当前的回复**

前台在“子任务完成后”返回结果示例如下：

```xml
<!-- 标签保留源码形式，说明文字翻译为中文 -->
<task id="子会话ID" state="completed">
  <summary>后台任务已完成：任务简述</summary>
  <task_result>
    子 Agent 返回的最终文本
  </task_result>
</task>
```

- **父会话空闲时**：写入通知，再启动新的主循环。
- **父会话正在运行时**：写入通知，复用已有执行；后续循环重新读取历史时，才把通知带给模型。
