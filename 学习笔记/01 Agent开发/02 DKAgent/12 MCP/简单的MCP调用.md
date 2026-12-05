
```
全流程：

Agent Host 启动
→ 创建 MCP Client
→ 根据 Transport 连接 MCP Server
→ initialize 协商协议和能力
→ MCP Client 请求 tools/list
→ Host 将 MCP Tool Schema 转成模型的 Function Tool Schema
→ Host 把用户消息和工具定义发送给 LLM
→ LLM 返回 tool call
→ Host 校验工具名、参数和权限
→ MCP Client 发送 tools/call
→ MCP Server 执行业务逻辑
→ Host 把执行结果作为 tool result 交回 LLM
→ LLM 生成最终回答

```


MCP 常规接入的本质是两次协议转换：

```
MCP Tool Schema → 模型认识的 Tool Schema
模型 Tool Call → MCP tools/call 请求
```

MCP Client 负责和 MCP Server 通信；Agent Host 负责模型循环。

## 1. Agent / Host

Host 是总控制器，负责：

- 保存对话历史。
- 调用大模型。
- 管理 MCP Client。
- 将 MCP 工具提供给模型。
- 执行模型产生的工具调用。
- 把结果交回模型。

```
// 创建 Agent Host，持有模型、消息历史和 MCP Client。
const host = {
  model,
  messages: [],
  mcpClients: new Map(),
};
```

MCP 本身不负责 Agent 推理，也不决定调用哪个工具。

## 2. 创建 MCP Client

Client 会向 Server 声明自己的身份和支持的能力。

```
// 创建 MCP Client；具体构造参数因 SDK 而异。
const client = new McpClient({
  name: "my-agent",
  version: "1.0.0",
});
```

在完整实现中，还可能注册：

- Sampling：Server 请求 Host 调用模型。
- Elicitation：Server 请求用户补充信息。
- 日志和通知处理器。
- 工具列表变化监听。

初学阶段先不实现这些。

## 3. 选择 Transport

Transport 决定 MCP 消息怎样传输。

### 本地 stdio

Host 启动一个子进程，通过标准输入输出通信：

```
// 启动本地 MCP Server 子进程。
const transport = new StdioTransport({
  command: "node",
  args: ["./server.js"],
});
```

适合本地工具、文件系统、数据库 CLI。

### 远程 Streamable HTTP

```
// 连接远程 MCP HTTP 服务。
const transport = new StreamableHttpTransport({
  url: "https://example.com?mcp=",
  headers: {
    Authorization: "Bearer ***",
  },
});
```

适合远程服务、团队共享能力和 OAuth。

## 4. connect / initialize

连接建立后，Client 和 Server 会进行初始化握手：

```
// 建立传输连接；多数 SDK 会在内部完成 initialize 握手。
await client.connect(transport);
```

概念上相当于：

```
// Client 声明协议版本和能力。
await transport.send({
  method: "initialize",
  params: {
    protocolVersion: "某个双方支持的版本",
    clientInfo: {
      name: "my-agent",
      version: "1.0.0",
    },
    capabilities: {},
  },
});

// Server 返回自身信息和支持的能力。
const initializeResult = await transport.receive();

// Client 通知 Server 初始化完成。
await transport.send({
  method: "notifications/initialized",
});
```

Server 的 capabilities 决定后续能否调用：

- `tools/list`
- `resources/list`
- `prompts/list`
- Sampling 或 Elicitation

注意：在真实 SDK 中，通常不要自己手写这些协议消息。

## 5. listTools

初始化成功后，Client 获取 Server 暴露的工具：

```
// 获取 MCP Server 的工具列表。
const result = await client.listTools();

// 得到工具名称、描述和 JSON Schema。
const mcpTools = result.tools;
```

结果大致如下：

```
// MCP Server 返回的工具定义。
const tool = {
  name: "get_weather",
  description: "查询指定城市的天气",
  inputSchema: {
    type: "object",
    properties: {
      city: {
        type: "string",
      },
    },
    required: ["city"],
  },
};
```

工具描述的质量会直接影响模型是否选对工具。

## 6. 把 Schema 注册给模型

不同模型供应商的工具格式不完全一样，需要做一次适配：

```
// 将 MCP 工具转换成模型支持的 Function Tool 格式。
const modelTools = mcpTools.map((tool) => ({
  type: "function",
  name: tool.name,
  description: tool.description,
  parameters: tool.inputSchema,
}));
```

然后随模型请求传入：

```
// 将对话和工具定义同时发送给模型。
const response = await model.generate({
  messages: host.messages,
  tools: modelTools,
});
```

严格来说，这通常不是永久“注册”，而是模型调用时把工具定义放进请求上下文。

## 7. 模型产生 Tool Call

模型不会直接访问 MCP Server，只会生成结构化调用请求：

```
// 模型根据用户问题选择工具并生成参数。
const toolCall = {
  id: "call_123",
  name: "get_weather",
  arguments: {
    city: "上海",
  },
};
```

Host 应验证：

- 工具是否真实存在。
- 参数是否符合 `inputSchema`。
- 是否需要用户审批。
- 工具是否有写入、删除或付费副作用。

## 8. client.callTool

Host 将模型调用转换为 MCP 请求：

```
// 将模型生成的调用转发给 MCP Server。
const mcpResult = await client.callTool({
  name: toolCall.name,
  arguments: toolCall.arguments,
});
```

概念上的协议消息是：

```
// MCP 的 JSON-RPC tools/call 请求。
const request = {
  method: "tools/call",
  params: {
    name: "get_weather",
    arguments: {
      city: "上海",
    },
  },
};
```

MCP Server 执行业务逻辑后返回 `content`、`structuredContent` 和 `isError` 等字段。

## 9. 把结果交还模型

Host 需要把 MCP 结果转换为模型要求的 Tool Result，并关联原来的调用 ID：

```
// 提取适合交给模型的结果内容。
const output =
  mcpResult.structuredContent ??
  mcpResult.content;

// 将工具结果写回对话历史。
host.messages.push({
  role: "tool",
  toolCallId: toolCall.id,
  content: JSON.stringify(output),
});

// 再次调用模型，让模型生成自然语言答案。
const finalResponse = await model.generate({
  messages: host.messages,
  tools: modelTools,
});
```

必须保留 `toolCallId`，否则模型无法判断该结果属于哪个调用。

如果模型再次产生 Tool Call，Host 就继续循环，直到模型输出最终文本。

## 10. close

任务或进程结束时关闭连接：

```
try {
  // 在这里运行 Agent 与工具调用循环。
  await runAgentLoop();
} finally {
  // 无论成功还是失败，都关闭 MCP Client 和 Transport。
  await client.close();
}
```

长生命周期 Agent 可以复用连接，不必每次请求后关闭；但进程退出、配置切换、取消任务时必须清理子进程、HTTP 会话和监听器。

## 完整最小伪代码

```
// 创建 MCP Client。
const client = new McpClient({
  name: "demo-agent",
  version: "1.0.0",
});

// 选择本地 stdio Transport。
const transport = new StdioTransport({
  command: "node",
  args: ["./mcp-server.js"],
});

try {
  // 连接并完成初始化握手。
  await client.connect(transport);

  // 获取 MCP 工具定义。
  const { tools: mcpTools } = await client.listTools();

  // 转换成模型支持的工具格式。
  const modelTools = convertMcpToolsToModelTools(mcpTools);

  // 保存用户消息。
  const messages = [
    {
      role: "user",
      content: "上海今天天气怎么样？",
    },
  ];

  while (true) {
    // 让模型基于消息和工具做决策。
    const response = await model.generate({
      messages,
      tools: modelTools,
    });

    // 保存模型本轮输出。
    messages.push(response.message);

    // 如果没有工具调用，说明模型已经生成最终答案。
    if (response.toolCalls.length === 0) {
      return response.text;
    }

    // 依次执行模型产生的工具调用。
    for (const call of response.toolCalls) {
      // 根据 Schema 验证工具名称和参数。
      validateToolCall(call, mcpTools);

      // 通过 MCP Client 调用对应 Server 工具。
      const result = await client.callTool({
        name: call.name,
        arguments: call.arguments,
      });

      // 将 MCP 返回值转换为模型的工具结果消息。
      messages.push({
        role: "tool",
        toolCallId: call.id,
        content: serializeMcpResult(result),
      });
    }
  }
} finally {
  // 确保异常和取消场景也能释放连接。
  await client.close();
}
```

这一阶段的完成标准是：能明确说出**模型从来不直接调用 MCP Server，所有调用都由 Host 接收、校验、转发并回填结果**。