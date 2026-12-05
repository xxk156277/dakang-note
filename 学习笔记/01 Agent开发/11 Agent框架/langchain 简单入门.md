下面按**语言无关的机制**整理；Python 和 TS 的 API 名称略有差异，不要求你重学一遍 Python 课程。课程范围是 `createAgent`、消息、流式输出、Tool/MCP、记忆、结构化输出、动态 Prompt 和人工介入。[官方课程目录](https://academy.langchain.com/courses/quickstart-langchain-essentials-typescript)

## 一条主链路

```
用户消息 → 组装当前上下文 → 调用模型
                         ↓
              模型返回工具调用？──否→ 最终回答
                         │是
                         ↓
              校验参数 → 执行 Tool → 回填结果 → 再次调用模型
```

核心判断：**模型提出调用哪个工具；程序负责校验和执行；Agent 负责让循环继续或结束。** `createAgent` 封装的是这条循环及其周边 Harness，不只是一次模型请求。[官方 Agent 说明](https://docs.langchain.com/oss/javascript/langchain/agents)

## 九个概念，压缩成四组

|组|要记住的边界|
|---|---|
|Model / Message|模型是调用接口；消息是带角色和内容的对话记录。模型输出可能是回答，也可能是 `tool_calls`。|
|Tool / MCP|Tool 是可执行能力及输入契约；MCP 是发现和接入外部能力的协议，接入后仍须处理权限、输入和执行结果。|
|Memory / Dynamic Prompt|Memory 决定跨轮次保留什么；动态 Prompt 决定**本次调用**给模型什么上下文。两者不能混为一谈。|
|Structured Output / Streaming / HITL|结构化输出约束最终结果；Streaming 暴露执行中的事件；HITL 让敏感动作暂停等待人决定。三者解决不同问题。|

其中，结构化输出应通过 Schema 获取并校验，不能把“模型回复了一段看似 JSON 的文本”当成已满足业务契约。[结构化输出文档](https://docs.langchain.com/oss/javascript/langchain/structured-output)

## 用 Pi / DKAgent 经验来对照

复习每个概念时，只问三个问题：

1. **谁拥有状态？** 消息历史、当前请求上下文、业务数据分别由谁保存？“有 Memory”不自动等于跨进程可恢复。
2. **谁拥有副作用？** 模型可以选择 Tool，但真正的参数校验、权限判断、执行和失败处理仍在程序侧。
3. **谁拥有可观测性？** 流中的文本片段、Tool 事件和最终结果不是同一种事件；Web SSE 只是向客户端传输这些事件的方式。

这也是你进入 LangGraph 前最重要的边界：LangChain 先提供可用的 Agent 循环；当你需要显式控制状态、分支、中断和恢复时，再研究 Graph。

## 不看资料自测

- 模型返回 `tool_calls` 后，为什么不能直接把参数交给任意函数执行？
- Tool 报错后，是抛出并终止，还是变成模型可见的结果？依据什么决定？
- 为什么 `structuredResponse` 比解析最终文本里的 JSON 更可靠？
- 同一个用户的第二轮请求，消息历史从哪里来？服务重启后还在吗？
- 客户端断开 SSE，Agent 是否也应取消？谁传递取消信号？
- 人工审批的是“模型的建议”，还是已经发生的副作用？

