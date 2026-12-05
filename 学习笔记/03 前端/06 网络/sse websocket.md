# WebSocket 与 SSE 面试问答

本文档基于 `babel-ai-assistant` 中真实代码整理，重点覆盖 `aiNative` 场景下 WebSocket 与 SSE 的选型、实现、异常处理和工具调用配合。

相关代码：

- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/service/chat/chatV3.ts`

- `/Users/xuxiaokang8/babel-ai-assistant/src/infra/chat/webSocket/index.ts`

- `/Users/xuxiaokang8/babel-ai-assistant/src/infra/chat/sse/sseV2.ts`

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/AiCommand/handler.ts`

## WebSocket 1：为什么 `command_mode` 下选择 WebSocket，而不是继续用 SSE？

### 面试回答

因为 AI 搭建场景不是单向流式回复，而是多轮工具交互。模型返回工具调用后，前端要执行搭建端指令，再把工具执行结果继续回传给模型。这个过程需要在同一个会话里双向通信，所以 `command_mode` 走 WebSocket 更合适。

SSE 更适合服务端单向推文本流，不适合会话中间前端再发工具结果。

### 项目实现

在 `chatV3.ts` 里选择传输方式：

```ts

const createTransport = match([

enhanceParams.session_type,

enhanceParams.ws,

])

.with(["command_mode", P._], () => createSocket)

.with([P._, true], () => createSocket)

.otherwise(() => createSSEV2);

```

所以：

```text

session_type === "command_mode" -> WebSocket

ws === true -> WebSocket

其他 -> SSE V2

```

## WebSocket 2：连接建立后，用户输入、页面上下文、工具执行结果分别怎么发给服务端？

### 面试回答

WebSocket 建连后，前端先读取最新页面信息，然后把用户输入和上下文一起通过 `userMessage` 发给服务端。后续如果模型返回工具调用，前端执行完工具后，会把工具结果追加到上下文里，再通过 WebSocket 的 `context` 事件回传给服务端。

### 项目实现

在 `webSocket/index.ts` 中，建连后发送用户消息：

```js
socket.on("connect", async () => {
	const enhancedContext = await getContext();

	socket.emit("userMessage", {
		prompt,

		context: {
			...context,

			...enhancedContext,
		},
	});
});
```

工具结果回传：

```js
return {
	send: async (message) => {
		const enhancedContext = await getContext();

		const enhancedMessage = produce(message, (draft) => {
			draft.context = {
				...draft.context,

				...enhancedContext,
			};
		});

		socket.emit("context", enhancedMessage);
	},
};
```

每次发送都会重新读页面信息：

```ts

executeBabelCommand("readPageInfo")

```

这样可以保证模型拿到工具执行后的最新页面摘要。

## WebSocket 3：AI 返回工具调用后，前端执行完指令，怎么把工具结果继续回传给模型？

### 面试回答

前端收到工具调用后，会根据工具名找到对应处理器。对于搭建指令，会走统一 command handler，执行 `executeBabelCommand`。执行结果会写入下一次请求上下文的 `tool_message` 或 `tool_error`，然后通过 WebSocket transport 的 `send` 发回服务端，让模型继续判断下一步。

### 项目实现

在 `AiCommand/handler.ts`：

```js
const result = await executeCommandTool(command, tool_param, {
	...options,

	tool,
});
```

然后写回上下文：

```js
draft.context = draft.context ?? {};

if ("msg" in result) {
	draft.context.tool_message = result.msg ?? "";
}

if ("error" in result) {
	draft.context.tool_error = result.error ?? "";
}
```

再发送：

```ts

transport.send(nextParams);

```

在 `command_mode` 下，这里的 `transport` 就是 WebSocket transport。

## WebSocket 4：WebSocket 断开、重复连接、用户中断生成时，前端怎么处理？

### 面试回答

当前实现里 WebSocket 明确关闭了自动重连，断开时会触发 `onClose`，把当前消息标记完成。用户主动中断时，会调用 `abort`，内部执行 `socket.disconnect()`，同时把当前服务端消息标记为 aborted。

### 项目实现

创建连接时关闭重连：

```js

const socket = io(baseUrl, {

reconnection: false,

...

});

```

断开时：

```js
socket.on("disconnect", () => {
	socket.close();

	callbacks.onClose({
		messageId: currentContentId,

		extParams,
	});
});
```

用户中断：

```js
abort: () => {
	socket.disconnect();
};
```

`chatV3` 中会先把消息状态改成：

```js
draft.status = "aborted";
```

如果没有内容，会展示：

```js
content: "已暂停生成";
```

## WebSocket 5：如果同时有多个工具调用或多轮指令执行，如何保证上下文和工具结果不会串？

### 面试回答

在 AI 对话层，工具块靠 `tool_id` 区分，同一个 `tool_id` 的更新会覆盖同一个工具块，不同 `tool_id` 会新增工具块。在搭建端指令层，每条指令还有独立 `requestId`，所以多个异步指令完成顺序不一致，也能回到自己的请求。WebSocket 负责会话通信，指令请求和响应的对应关系由 `requestId` 保证。

### 项目实现

工具块按 `tool_id` 更新：

```ts

const lastToolBlock = draft.content?.find(

block => isToolBlock(block) && block.content.tool_id === toolId

);

```

Tower 指令层用 `requestId`：

```ts

pendingCommandsMap.set(requestId, new CommandTools(requestId, this))

```

响应时也带同一个 `requestId`：

```ts

this.postMessage(data, requestId, true, 200, 0, message || 'OK')

```

总结：

```text

AI 消息层：tool_id 区分工具块

Tower 指令层：requestId 区分指令请求

```

## SSE 1：项目里哪些场景走 SSE？哪些场景不会走 SSE？

### 面试回答

当前项目里，非 `command_mode` 的普通流式对话默认走 SSE V2。如果显式传了 `ws: true`，或者会话类型是 `command_mode`，就不会走 SSE，而是走 WebSocket。AI 搭建指令场景属于 `command_mode`，所以不走 SSE。

### 项目实现

在 `chatV3.ts`：

```ts

.with(["command_mode", P._], () => createSocket)

.with([P._, true], () => createSocket)

.otherwise(() => createSSEV2);

```

SSE 实现在：

```text

/Users/xuxiaokang8/babel-ai-assistant/src/infra/chat/sse/sseV2.ts

```

接口是：

```ts

const url = getEndPoint("/v2/dialogue/stream");

```

## SSE 2：SSE 返回的是单向流，前端如何把流式文本逐步拼到消息列表里？

### 面试回答

SSE 每收到一段文本 chunk，就通过回调交给聊天服务层。服务层会判断最后一个消息块是不是文本块，如果是就追加内容；如果不是，就新建一个文本块。这样消息列表能边收边渲染。

### 项目实现

SSE 收到消息：

```ts

callbacks.onTextChunk(textChunk);

```

`chatV3` 中拼接文本：

```ts

const lastBlock = draft.content?.at(-1);

if (lastBlock && isTextBlock(lastBlock)) {

lastBlock.content += message;

} else {

draft.content?.push({

type: "text",

content: message,

});

}

```

然后通知 UI：

```ts

callbacks?.onMessage?.({

...serverMessage,

});

```

## SSE 3：SSE 和 WebSocket 在大模型流式输出场景里各有什么优缺点？

### 面试回答

SSE 的优点是简单，天然适合服务端到前端的单向流式文本，基于 HTTP，接入成本低。缺点是它不适合会话中间继续从前端发工具结果，如果要做多轮工具调用，需要额外请求。

WebSocket 的优点是双向通信，适合 Agent 工具执行这种“模型返回工具、前端执行、再回传结果”的闭环。缺点是连接管理更复杂，需要处理断开、重连、关闭、会话状态等问题。

所以项目里普通流式对话走 SSE，命令模式走 WebSocket。

### 项目实现

当前 SSE transport 明确不支持会话中途继续发送消息：

```ts

send: () => {

throw new Error("SSE 未支持会话中回复消息");

}

```

而 WebSocket transport 支持：

```ts

socket.emit("userMessage", ...)

socket.emit("context", ...)

```

## SSE 4：SSE 流式返回中，如果出现半截 JSON、异常断流、服务端错误，前端怎么兜底？

### 面试回答

当前代码里，对工具调用的识别是比较朴素的：只有当 content 是字符串，并且以 `{` 开头、以 `}` 结尾时，才会当成工具 JSON 解析。半截 JSON 不会进入工具解析逻辑，更可能被当作普通文本 chunk。异常断流或服务端错误会走 `onerror`，聊天服务层会把消息置为 error，并展示兜底文案。

所以从真实代码看，SSE 这里没有复杂的半截 JSON 聚合恢复机制。

### 项目实现

SSE 工具识别：

```ts

if (content.startsWith("{") && content.endsWith("}")) {

const tool = JSON.parse(content) as Tool;

callbacks.onTool(tool);

return;

}

```

错误处理：

```ts

onerror: (error) => {

callbacks.onError(error);

throw error;

}

```

`chatV3` 中错误兜底：

```ts

draft.status = "error";

draft.content = [

{

type: "text",

content: "研发哥哥走丢了，请重新试试~",

},

];

```

中断处理：

```ts

abortController.abort("User Abort");

```

## SSE 5：如果 AI 回复里包含 Markdown、代码块或工具样式内容，SSE 场景下如何边接收边渲染，并避免性能问题和 XSS？

### 面试回答

从当前传输层代码看，SSE 只负责把文本 chunk 或工具对象回调给上层，具体 Markdown 渲染和 XSS 处理不在 SSE 这一层。流式文本会先进入消息块，再由消息渲染组件展示。

所以如果严格基于当前代码回答：SSE 层没有看到专门的 Markdown 半闭合代码块处理，也没有在传输层看到 XSS 过滤逻辑。这个通常应该放在消息渲染层，比如使用安全的 Markdown 渲染器、禁用原始 HTML、对链接和 HTML 做 sanitizer。

### 项目实现

SSE 层只做：

```text

1. JSON.parse(event.data)

2. 判断 content 是工具还是文本

3. callbacks.onTextChunk / callbacks.onTool

```

没有看到它做：

```text

Markdown AST 修复

代码块闭合补全

HTML sanitize

XSS 过滤

```

准确表述：

> 当前项目里不能说 SSE 层解决了 XSS，它不是这一层的职责。更合理的设计是在最终 Markdown 渲染组件里做安全策略，比如不允许直接渲染原始 HTML，对链接协议做白名单，对危险标签做过滤。
