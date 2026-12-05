一个 Agent 完全可以接入多个 MCP Server。

在这个项目里：

- `mcp`：一个统一的 MCP 网关工具，适合发现能力和单次调用。
- `mcpScript`：一个批量编排工具，适合在一次工具调用中执行多个 MCP 操作。
- 两者都不是 MCP Server，而是 `pi-mcp-adapter` 暴露给 Pi Agent 的工具。
- `mcpScript` 不是 MCP 标准能力，是这个适配器额外提供的编排层。

整体关系：

```
Pi Agent
├── Pi 原生工具
├── mcp：统一网关
├── mcpScript：多调用编排器
└── direct tools：选配的 MCP 工具快捷入口
      ↓
pi-mcp-adapter
├── GitHub MCP Server
├── Chrome MCP Server
├── Database MCP Server
└── 其他 MCP Server
```

## 一、`mcp` 是什么

`mcp` 是适配器注册给 Pi 的一个普通 Tool，但内部代理多个 MCP Server。

它主要解决一个问题：**不要把所有 MCP 工具定义一次性塞进模型上下文。**

假设有三个 MCP Server，每个暴露几十个工具。如果全注册为 direct tools，模型每轮都要携带这些工具的名称、描述和 Schema。

`mcp` 只暴露一个相对稳定的网关：

```
// 搜索所有 MCP Server 中与 Issue 相关的工具。
mcp({ search: "search GitHub issues" });

// 查看候选工具的参数定义。
mcp({ describe: "github_search_issues" });

// 调用具体工具。
mcp({
  tool: "github_search_issues",
  args: {
    query: "repo:openai/openai-agents-js is:open label:bug",
  },
});
```

### `mcp` 支持的模式

|参数|作用|
|---|---|
|无参数|查看服务器状态和工具数量|
|`server`|列出指定 Server 的工具|
|`search`|按名称、描述搜索工具|
|`describe`|查看工具参数 Schema|
|`instructions`|查看 Server 提供的使用说明|
|`connect`|连接或重连 Server，并刷新元数据|
|`tool + args`|调用一个具体 MCP 工具|
|`action`|处理 OAuth、UI 消息等特殊操作|

代码设定了固定优先级：

```
action
> tool
> connect
> describe
> instructions
> search
> server
> status
```

因此一次调用不要同时表达多个意图，否则优先级高的字段会胜出。

### 单次调用的内部链路

```
mcp({ tool, args })
→ 定位工具属于哪个 Server
→ 必要时懒连接
→ OAuth 鉴权
→ 参数解析
→ 用户审批
→ client.callTool()
→ 会话失效时受控重连一次
→ 限制过大输出
→ 返回 Agent
```

核心实现位于 [index.ts (line 1110)](/Users/xuxiaokang/apps/DK-Agent/pi-mcp-adapter/index.ts:1110) 和 [proxy-modes.ts (line 921)](/Users/xuxiaokang/apps/DK-Agent/pi-mcp-adapter/proxy-modes.ts:921)。

## 二、`mcpScript` 是什么

`mcpScript` 用于在**一次 Pi 工具调用**中完成多个 MCP 调用，并允许加入 JavaScript 控制逻辑：

- 串行调用。
- 并行调用。
- 循环和分页。
- 根据前一步结果决定下一步。
- 聚合多个 Server 的结果。

例如先查询 Issue，再查询相关代码：

```
// 搜索 GitHub MCP 中能够查询 Issue 的工具。
const { items } = await tools.search({
  query: "search issues",
  server: "github",
});

const candidate = items[0];
if (!candidate) {
  return { error: "没有找到 Issue 搜索工具" };
}

// 查看工具的真实参数定义，避免猜测参数。
const descriptor = await tools.describe({
  path: candidate.path,
});

if (descriptor.error) {
  return descriptor;
}

// 调用找到的 MCP 工具。
const result = await tools.call(descriptor.path, {
  query: "is:open label:bug",
});

if (!result.ok) {
  return result;
}

// 只返回最终需要的信息。
return result.data;
```

### 为什么不连续调用多次 `mcp`

如果 Agent 连续调用：

```
mcp search
→ 模型推理
→ mcp describe
→ 模型推理
→ mcp call
→ 模型推理
→ mcp call
```

每一步都会形成新的 Agent 工具往返。

使用 `mcpScript`：

```
模型生成一段脚本
→ 一个 mcpScript 调用
→ 脚本内部完成搜索、描述、循环和多次调用
→ 一次性返回聚合结果
```

它可以减少模型往返次数，但不一定减少 MCP Server 的实际请求次数。

### 重要边界

- 只能调用 MCP 工具，不能调用 Pi 的读文件、Shell、编辑等普通工具。
- 每个内部调用仍然经过懒连接、OAuth、审批和会话恢复。
- MCP 调用失败返回 `{ ok: false, error }`，不会自动终止整个脚本。
- 默认超时为 30 秒，超时后终止 Worker。
- 中间成功结果累计传输预算为 16 MiB。
- 这是“可信 JavaScript”执行入口，不应把不可信文本直接拼成代码执行。

实现入口见 [index.ts (line 1062)](/Users/xuxiaokang/apps/DK-Agent/pi-mcp-adapter/index.ts:1062)，使用说明见 [mcp-scripting/SKILL.md (line 7)](/Users/xuxiaokang/apps/DK-Agent/pi-mcp-adapter/skills/mcp-scripting/SKILL.md:7)。

## 三、一个 Agent 如何接多个 MCP

配置中每个键代表一个 MCP Server：

```
{
  // 一个 Agent 会话同时配置多个 MCP Server。
  "mcpServers": {
    "github": {
      "url": "https://github.example.com/mcp"
    },
    "chrome": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@1.6.0"]
    },
    "database": {
      "command": "node",
      "args": ["./database-mcp-server.js"]
    }
  }
}
```

每个 Server 独立拥有：

- 传输连接。
- 生命周期策略。
- OAuth/Bearer 凭证。
- 工具、资源和 Prompt 元数据。
- 超时与失败退避状态。

默认采用懒连接，所以“配置了十个 Server”不等于“启动十个进程”。只有实际使用某个 Server 时才连接它。

## 四、怎么选择

|场景|选择|
|---|---|
|不知道有什么工具|`mcp search`|
|想看参数|`mcp describe`|
|只调用一次|`mcp tool`|
|高频且固定的单个能力|direct tool|
|分页、循环、串联、并行|`mcpScript`|
|同时聚合多个 MCP Server|`mcpScript`|
|需要 Shell、文件编辑等能力|交还 Agent，由 Pi 原生工具完成|

一句话记忆：

> `mcp` 是 MCP 能力的“服务台”，`mcpScript` 是 MCP 能力的“批处理工作流”，direct tool 是“快捷按钮”。