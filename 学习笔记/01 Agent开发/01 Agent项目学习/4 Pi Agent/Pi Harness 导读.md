## 0. 这篇文档讲什么

学习 agent 最常见的误区是：直接看代码，被事件、消息、工具、队列这些名词淹没。

本文按"先概念、后代码"的顺序组织，只讲 `packages/agent` 这个包。读完你应能回答：

- Agent 内部用的消息和 LLM 认识的消息有什么区别？
- 一次 `prompt()` 调用，背后发生了什么？（事件流）
- "agent 循环"到底是什么？（turn 模型）
- 工具是怎么被调用、怎么把结果送回给 LLM 的？
- Steering / Follow-up 这两个"旁路输入"是干什么的？

## 1. 三层架构总览

`pi` 是一个 monorepo，学习 agent 只需关心下面这条链：

```mermaid

graph LR

A[packages/ai<br/>LLM 能力层] --> B[packages/agent<br/>Agent 核心 - 本文]

B --> C[packages/coding-agent<br/>pi 产品本体]

```


| 层            | 包                               | 职责                   | 关键文件                         |
| ------------ | ------------------------------- | -------------------- | ---------------------------- |
| LLM 能力层      | `@earendil-works/pi-ai`         | 模型注册、提供商、流式请求、基础消息类型 | `packages/ai/src/`           |
| **Agent 核心** | `@earendil-works/pi-agent-core` | 状态、循环、事件、工具执行        | `packages/agent/src/`        |
| 产品层          | `@earendil-works/pi`            | 把 Agent 组装成完整编程助手    | `packages/coding-agent/src/` |

`packages/agent/src/` 内部又分三层，理解这三层是读懂一切的关键：

```mermaid

graph TD

A[Agent 类 agent.ts<br/>高层封装：状态 + 事件 + 队列] --> B[agent-loop.ts<br/>低层循环：turn 模型]

B --> C[harness/ 编排层<br/>会话持久化 / 压缩 / 内置工具]

```

本文第 2~5 节讲概念，第 6 节讲 `Agent` 类，第 7~9 节讲具体机制，第 10 节讲低层 API。

## 2. 核心概念一：AgentMessage vs LLM Message

这是整个包最核心的一个区分。

**LLM 只认识三种角色**：`user`、`assistant`、`toolResult`（工具结果）。这是 AI 提供商 API 规定的，无法扩展。

**Agent 内部使用 `AgentMessage`**：它更灵活，除标准消息外，还允许你通过"声明合并"添加自定义角色（如 UI 通知、进度条消息），这些消息 LLM 根本不认识。

两者的关系：

```text

AgentMessage[] ──convertToLlm()──> Message[] ──> 发送给 LLM

(灵活，可含自定义类型) (只有 user/assistant/toolResult)

```

默认的 `convertToLlm` 就是一个过滤器，只保留三种标准角色：

```typescript

// agent.ts 中的默认实现

function defaultConvertToLlm(messages: AgentMessage[]): Message[] {

return messages.filter(

(message) =>

message.role === "user" ||

message.role === "assistant" ||

message.role === "toolResult",

);

}

```

> **记忆锚点**：`AgentMessage` 是"内部语言"，`Message` 是"对外语言"，`convertToLlm` 是翻译官。

**为什么要这样设计？** 因为 agent 是状态机，需要在对话里夹带大量"只有程序看得懂、LLM 不该看"的元信息（例如：这条消息只用于 UI 展示、这条是临时系统通知）。把它们混进发给 LLM 的上下文里会污染模型，所以用两层消息 + 一个转换函数隔离。

## 3. 核心概念二：消息流（每次调 LLM 前发生了什么）

每次调用 LLM 之前，消息会经历两个阶段：

```text

AgentMessage[] ──transformContext()──> AgentMessage[] ──convertToLlm()──> Message[] ──> LLM

(可选：裁剪/注入) (必需：过滤/转换)

```

- **`transformContext`**：`(messages, signal) => Promise<AgentMessage[]>`。用来在发给 LLM 之前做"手术"——裁剪过长的历史（压缩 compaction）、注入外部上下文（如刚读取的文件内容）。**输入输出都是 `AgentMessage[]`**，所以在这一步你仍然可以自由使用自定义类型。

- **`convertToLlm`**：`(messages) => Message[]`。把 `AgentMessage[]` 变成 LLM 能吃的 `Message[]`。**必须执行**，否则自定义消息类型会被直接发给 LLM 导致报错。

对应源码：`packages/agent/src/agent-loop.ts` 的 `streamAssistantResponse()`，你可以在里面看到清晰的调用顺序：

```typescript

// ① 先做上下文变换（AgentMessage[] → AgentMessage[]）

let messages = context.messages;

if (config.transformContext) {

messages = await config.transformContext(messages, signal);

}

// ② 再转换成 LLM 消息（AgentMessage[] → Message[]）

const llmMessages = await config.convertToLlm(messages);

// ③ 组装成 Context 发给流式函数

const llmContext: Context = {

systemPrompt: context.systemPrompt,

messages: llmMessages,

tools: context.tools,

};

const response = await streamFunction(config.model, llmContext, { ... });

```

> 源码位置：`packages/agent/src/agent-loop.ts`，搜索 `streamAssistantResponse`。

## 4. 核心概念三：事件流（一次对话的全过程）

`Agent` 通过事件对外"广播"进度，UI 层靠订阅事件来渲染界面。理解事件序列 = 理解 agent 的行为模型。

### 4.1 简单对话（无工具）的事件序列

调用 `agent.prompt("Hello")`：

```text

prompt("Hello")

├─ agent_start

├─ turn_start

├─ message_start { message: userMessage } // 你的输入

├─ message_end { message: userMessage }

├─ message_start { message: assistantMessage } // LLM 开始回复

├─ message_update { message: partial... } // 流式增量文本

├─ message_update { message: partial... }

├─ message_end { message: assistantMessage } // 完整回复

├─ turn_end { message, toolResults: [] }

└─ agent_end { messages: [...] }

```

### 4.2 带工具调用的事件序列

如果 LLM 决定调用工具，循环会继续"再转一圈"：

```text

prompt("Read config.json")

├─ agent_start

├─ turn_start

├─ message_start/end { userMessage }

├─ message_start { assistantMessage with toolCall }

├─ message_update...

├─ message_end { assistantMessage }

├─ tool_execution_start { toolCallId, toolName, args }

├─ tool_execution_update { partialResult } // 工具流式输出时

├─ tool_execution_end { toolCallId, result }

├─ message_start/end { toolResultMessage } // 工具结果作为消息入队

├─ turn_end { message, toolResults: [toolResult] }

│

├─ turn_start // 下一轮

├─ message_start { assistantMessage } // LLM 看到工具结果后继续

├─ message_update...

├─ message_end

├─ turn_end

└─ agent_end

```

### 4.3 事件速查表

| 事件                                                                      | 含义                                   |
| ----------------------------------------------------------------------- | ------------------------------------ |
| `agent_start` / `agent_end`                                             | 整个运行开始 / 结束（`agent_end` 是最后的屏障事件）    |
| `turn_start` / `turn_end`                                               | 一个 turn 开始 / 结束（一次 LLM 调用 + 可能的工具执行） |
| `message_start` / `message_update` / `message_end`                      | 消息开始 / 流式更新（**仅 assistant**）/ 完成     |
| `tool_execution_start` / `tool_execution_update` / `tool_execution_end` | 工具开始 / 流式进度 / 完成                     |

> **记忆锚点**：`turn`（回合）= 一次 LLM 调用 + 它引发的工具执行；`agent` = 很多个 `turn` 直到停止。

## 5. 核心概念四：Agent 循环 = turn 模型（最重要的部分）

这是整个 agent 的"心脏"，在 `packages/agent/src/agent-loop.ts` 的 `runLoop()`（约第 155 行）。

伪代码：

```text

while (还有事可做) {
// 1. 注入待处理消息（steering / follow-up）
// 2. 调 LLM，流式拿到 assistant 回复
// 3. 从回复中提取 toolCall
// 4. 如果有工具调用 → 执行工具 → 把 toolResult 塞回上下文 → 回到第 2 步
// 如果没有工具调用 → 本回合结束，检查是否有 steering / follow-up 消息
}

```

实际代码骨架（做了简化）：

```typescript

while (true) {

let hasMoreToolCalls = true;

// 内层循环：处理工具调用和 steering 消息

while (hasMoreToolCalls || pendingMessages.length > 0) {

// ① 注入待处理消息

// ② 流式拿 assistant 回复

const message = await streamAssistantResponse(...);

// ③ 提取工具调用

const toolCalls = message.content.filter((c) => c.type === "toolCall");

if (toolCalls.length > 0) {

// ④ 执行工具，结果塞回上下文

hasMoreToolCalls = !executedToolBatch.terminate;

}

await emit({ type: "turn_end", ... });

// ⑤ 检查 steering 消息

pendingMessages = (await config.getSteeringMessages?.()) || [];

}

// 外层循环：没有工具和 steering 了，检查 follow-up

const followUpMessages = (await config.getFollowUpMessages?.()) || [];

if (followUpMessages.length > 0) {

pendingMessages = followUpMessages;

continue; // 再转一轮

}

break; // 全部结束

}

```

**三个停止条件**（都满足就 `agent_end`）：

1. 本回合没有工具调用

2. 没有 steering 消息排队

3. 没有 follow-up 消息排队

**工具返回 `terminate: true`** 可以提前终止：只有当一个批次里**所有**工具结果都设置了 `terminate: true`，才会跳过后续的自动 LLM 调用。混合批次继续正常跑。

## 6. 核心概念五：Agent 类（高层封装）

`Agent` 类（`packages/agent/src/agent.ts`）是低层循环的"有状态"封装，负责：

- 拥有当前对话记录（transcript）

- 发出生命周期事件并等待订阅者

- 执行工具

- 暴露 `steer()` / `followUp()` 队列 API

### 6.1 状态（`agent.state`）

```typescript

interface AgentState {

systemPrompt: string;

model: Model<any>;

thinkingLevel: ThinkingLevel;

tools: AgentTool<any>[];

messages: AgentMessage[];

readonly isStreaming: boolean;

readonly streamingMessage?: AgentMessage; // 流式中的部分消息

readonly pendingToolCalls: ReadonlySet<string>;

readonly errorMessage?: string;

}

```

注意：`state.tools` / `state.messages` 的**赋值**会复制顶层数组后再存，避免外部直接改坏内部状态。

### 6.2 主要方法

| 方法 | 作用 |

|---|---|

| `prompt(msg)` | 发起一次新对话（文本 / 带图 / 直接给 `AgentMessage`） |

| `continue()` | 从当前上下文继续（最后一条必须是 `user` 或 `toolResult`），用于错误重试 |

| `steer(msg)` | 在工具运行期间插入消息（旁路输入 1） |

| `followUp(msg)` | 在 agent 快停止时排队任务（旁路输入 2） |

| `abort()` | 取消当前运行 |

| `waitForIdle()` | 等运行和所有 `agent_end` 订阅者完成 |

| `reset()` | 清空对话和队列 |

| `subscribe(listener)` | 订阅事件，返回取消订阅函数 |

### 6.3 关键钩子（beforeToolCall / afterToolCall）

```typescript

// 工具参数校验后、执行前运行。可阻止执行。

beforeToolCall: async ({ toolCall, args, context }) => {

if (toolCall.name === "bash") {

return { block: true, reason: "bash is disabled" };

}

},

// 工具执行后、事件发出前运行。可改写结果 / 提前终止。

afterToolCall: async ({ toolCall, result, isError, context }) => {

if (toolCall.name === "notify_done" && !isError) {

return { terminate: true };

}

},

```

## 7. 核心概念六：工具（AgentTool）

工具是 agent 与外部世界交互的接口。用 `typebox` 的 `Type.Object` 声明参数 schema（同时用于校验和给 LLM 的 function calling 定义）。

```typescript

const readFileTool: AgentTool = {

name: "read_file",

label: "Read File", // UI 展示用

description: "Read a file's contents",

parameters: Type.Object({

path: Type.String({ description: "File path" }),

}),

executionMode: "sequential", // 可选：覆盖全局执行模式

execute: async (toolCallId, params, signal, onUpdate) => {

const content = await fs.readFile(params.path, "utf-8");

// 可选：流式进度

onUpdate?.({ content: [{ type: "text", text: "Reading..." }], details: {} });

// 返回结果

return {

content: [{ type: "text", text: content }],

details: { path: params.path, size: content.length },

};

},

};

```

### 错误处理铁律

**工具失败就 `throw`，不要返回错误文本当内容。** agent 会捕获异常，以 `isError: true` 的工具错误形式报告给 LLM，让模型自己决定下一步（比如换个路径重试）。

### 执行模式（`toolExecution`）

- `parallel`（默认）：同批工具**并发**执行；`tool_execution_end` 按完成顺序发，但持久化的 toolResult 消息按 assistant 里出现的顺序排。

- `sequential`：逐个执行（历史行为）。

- 单工具可用 `executionMode` 覆盖；**只要批次里有一个工具要求 `sequential`，整个批次就退化为串行**。

## 8. 核心概念七：Steering 与 Follow-up

这是 `Agent` 类区别于普通"问答"的关键——它支持**运行中注入输入**。

```mermaid

graph TD

P[prompt] --> L[agent 运行中...]

L -->|工具运行期间| S[steer 消息立即注入<br/>下个回合生效]

L -->|agent 即将停止| F[followUp 消息<br/>再转一个回合]

```

- **`steer(msg)`**：在工具还在跑的时候插入消息（例如"停！换个思路"）。steering 消息会**插到当前回合之后、下一个 LLM 回合之前**。

- **`followUp(msg)`**：当 agent 已经无事可做（没有工具、没有 steering）时，检查 follow-up 队列，若有则再跑一个回合。

队列模式 `one-at-a-time`（默认）每次只注入一条最旧的；`all` 一次注入全部。

```typescript

// 工具运行中：打断

agent.steer({ role: "user", content: "Stop! Do this instead.", timestamp: Date.now() });

// agent 快结束时：追加任务

agent.followUp({ role: "user", content: "Also summarize the result.", timestamp: Date.now() });

// 丢弃排队消息

agent.clearSteeringQueue();

agent.clearFollowUpQueue();

agent.clearAllQueues();

```

## 9. 核心概念八：自定义消息类型（声明合并）

想给对话夹带"私有消息"？用 TypeScript 声明合并扩展 `AgentMessage`：

```typescript

declare module "@earendil-works/pi-agent-core" {

interface CustomAgentMessages {

notification: { role: "notification"; text: string; timestamp: number };

}

}

// 现在这样是合法的

const msg: AgentMessage = { role: "notification", text: "Info", timestamp: Date.now() };

```

然后在 `convertToLlm` 里决定怎么处理（通常过滤掉，不让 LLM 看到）：

```typescript

const agent = new Agent({

streamFn: models.streamSimple.bind(models),

convertToLlm: (messages) =>

messages.flatMap((m) => {

if (m.role === "notification") return []; // 过滤掉

return [m];

}),

});

```

## 10. 高层 API vs 低层 API：什么时候用哪个

| | `Agent` 类（高层） | `agentLoop()`（低层） |

|---|---|---|

| 拥有状态 | ✅ 自己维护 transcript | ❌ 状态由你传入的 `context` 管理 |

| 事件订阅 | ✅ `subscribe()` | ✅ 流式 `for await` |

| 事件屏障 | ✅ 订阅者 await 后才继续 | ⚠️ 观察式，不等待你的异步处理 |

| 适用场景 | 构建 UI 应用 | 需要完全掌控循环的底层工具 |

> 低层流是"观察式"的：它保证事件顺序，但**不会**等你异步处理完再进入下一阶段。如果希望"消息处理完成"成为工具预检前的屏障，用 `Agent` 类而不是裸 `agentLoop()`。

## 11. 建议的代码阅读顺序（对照本文）

学完概念后，按这个顺序读源码，每读一步都回看本文对应章节：

1. **`packages/agent/test/scratch/simple.ts`** —— 最小完整示例（先跑通）

2. **`packages/agent/src/types.ts`** —— 看 `AgentMessage` / `AgentTool` / `AgentEvent` / `StreamFn` / `AgentLoopConfig` 的完整定义（对应本文第 2、7 节）

3. **`packages/agent/src/agent-loop.ts` 的 `runLoop()`** —— 逐行读循环（对应第 5 节）

4. **`packages/agent/src/agent.ts`** —— 读 `Agent` 类（对应第 6 节）

5. **`packages/agent/test/agent.test.ts`、`test/agent-loop.test.ts`** —— 把测试当"可执行文档"

6. **`packages/agent/src/harness/agent-harness.ts`** —— 编排层（会话、压缩），进阶

7. **`packages/agent/src/harness/tools/`** —— 看 `read.ts` / `write.ts` / `edit.ts` / `bash.ts` 真实工具实现，进阶

## 12. 核心概念速查卡（打印出来贴在屏幕边）

```text

LLM 只认识：user / assistant / toolResult

Agent 内部：AgentMessage（可扩展自定义角色）

转换：transformContext(可选, 裁剪/注入) → convertToLlm(必需, 过滤/转换) → LLM

一次 prompt() 的事件流：

agent_start → [turn_start → message_start → message_update* → message_end

→ tool_execution_start/update/end* → turn_end]* → agent_end

turn = 一次 LLM 调用 + 它的工具执行；agent = 多个 turn 直到停止

停止条件：无工具调用 + 无 steering + 无 follow-up

steer = 工具运行中插入；followUp = 快停止时排队再转一圈

工具失败要 throw，不要返回错误文本

toolExecution: parallel(默认) | sequential；一个 sequential 拖垮整批

```
