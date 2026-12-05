## **一、SSE 原理**

### SSE 用法简介

SSE，全称是 `Server-Sent Events`，中文可以理解为“服务器推送事件”。
它的核心特点是：

1. 单向通信：服务端 -> 客户端
2. 客户端发起一个 普通 HTTP 请求，服务端不断开
3. 服务端持续往这个响应里写入文本数据，浏览器边接收边触发 message 事件

### 服务端 Express

```js
app.get("/stream", (req, res) => {
	res.set({
		"Content-Type": "text/event-stream",
		"Cache-Control": "no-cache",
		Connection: "keep-alive",
		"X-Accel-Buffering": "no",
	});

	let seq = 0;
	const timer = setInterval(() => {
		seq++;
		// 带 id，方便断点续传时用 Last-Event-ID
		res.write(`id: ${seq}\n`);
		res.write(`event: token\n`);
		res.write(`data: {"text":"第${seq}段"}\n\n`);

		if (seq === 3) {
			clearInterval(timer);
			res.write(`event: done\n`);
			res.write(`data: [DONE]\n\n`);
			res.end(); // 服务端主动关闭
		}
	}, 500);

	req.on("close", () => {
		clearInterval(timer); // 客户端断开，停止推送
	});
});
```

### 客户端：EventSource

```js
console.log("1. 创建 EventSource");
const es = new EventSource("/stream");

// ---- 阶段一：连接建立 ----
es.onopen = () => {
	console.log("2. onopen：连接已建立，readyState =", es.readyState); // 1 = OPEN
};

// ---- 阶段二：接收数据 ----
es.addEventListener("token", (e) => {
	console.log("3. token 事件：", e.data, "| lastEventId =", e.lastEventId);
	// lastEventId 就是服务端写的 id，重连后浏览器会自动带上
});

// ---- 阶段三：结束信号 ----
es.addEventListener("done", (e) => {
	console.log("4. done 事件：", e.data);
	// 收到结束信号，主动关闭，避免浏览器自动重连
	es.close();
	console.log("5. 已调用 close()，readyState =", es.readyState); // 2 = CLOSED
});

// ---- 错误与重连 ----
es.onerror = (err) => {
	if (es.readyState === EventSource.CLOSED) {
		console.log("!! 连接已关闭，不会重连");
	} else if (es.readyState === EventSource.CONNECTING) {
		console.log(
			"!! 连接断开，浏览器正在自动重连，readyState =",
			es.readyState
		);
		// 0 = CONNECTING
	}
};
```

服务端返回的

```js
1. 创建 EventSource
2. onopen：连接已建立，readyState = 1
3. token 事件：{"text":"第1段"} | lastEventId = 1
4. token 事件：{"text":"第2段"} | lastEventId = 2
5. token 事件：{"text":"第3段"} | lastEventId = 3
6. done 事件：[DONE]
7. 已调用 close()，readyState = 2
```

### 断线重连

浏览器会记住最后一次收到的 `id`，断线重连时通过 `Last-Event-ID` 请求头告诉服务端。

服务端可以通过 `retry` 指定重连间隔：

```js
retry: 3000;
data: connected;
```

不过注意几个点：

1. SSE 自动重连不是“断点续传”的完整方案，它只是带上最后事件 ID。
2. 服务端必须自己实现根据 `Last-Event-ID` 补发消息。
3. 如果服务端消息没有持久化，断线期间的数据可能丢失。
4. 如果服务端主动返回非 200、错误头、鉴权失败，浏览器行为需要单独处理。

### 心跳

SSE 里最常见的是发送注释行：

```js
: ping
```

SSE 协议里，以 `:` 开头的是注释，浏览器不会触发 `message` 事件，但可以让连接保持活跃。
服务端可以每 15 到 30 秒发一次：

```js
: heartbeat
```

### 流程图

SSE 的底层模型可以这样理解：

```
Browser
  |
  | GET /stream
  |
Server
  |
  | HTTP/1.1 200 OK
  | Content-Type: text/event-stream
  |
  | data: message1\n\n
  | data: message2\n\n
  | data: message3\n\n
```

## **二、WebSocket 原理**

WebSocket 是一种全双工通信协议。

它一开始通过 HTTP 发起握手请求：

```js
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: xxx
Sec-WebSocket-Version: 13
```

服务端同意升级后返回：

```js
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: xxx
```

之后，这条连接就不再是普通 HTTP 请求响应模型，而是升级成 WebSocket 协议。

WebSocket 的特点是：

```
客户端可以随时发
服务端也可以随时发
双方地位对等
同一条 TCP 连接上双向通信
```

### 服务端

```js
const WebSocket = require("ws");
const wss = new WebSocket.Server({ port: 8080 });

wss.on("connection", (ws) => {
	console.log("客户端已连接");

	let seq = 0;
	const timer = setInterval(() => {
		seq++;
		ws.send(JSON.stringify({ type: "token", seq, text: `第${seq}段` }));

		if (seq === 3) {
			clearInterval(timer);
			ws.send(JSON.stringify({ type: "done" }));
			ws.close(1000, "normal"); // 正常关闭
		}
	}, 500);

	// 处理客户端心跳
	ws.on("message", (raw) => {
		const msg = JSON.parse(raw);
		if (msg.type === "ping") {
			ws.send(JSON.stringify({ type: "pong" }));
		}
	});

	ws.on("close", () => clearInterval(timer));
});
```

### 客户端

```js
let ws;
let heartbeatTimer;
let reconnectAttempts = 0;
let manualClose = false;

function connect() {
	console.log("1. 创建 WebSocket，readyState =", WebSocket.CONNECTING);

	ws = new WebSocket("ws://localhost:8080");

	// ---- 阶段一：连接建立 ----
	ws.onopen = () => {
		console.log("2. onopen：连接已建立，readyState =", ws.readyState); // 1 = OPEN
		reconnectAttempts = 0; // 连上了，重置退避计数

		// 启动应用层心跳（WebSocket 浏览器 API 不支持协议层 ping）
		heartbeatTimer = setInterval(() => {
			if (ws.readyState === WebSocket.OPEN) {
				ws.send(JSON.stringify({ type: "ping" }));
			}
		}, 30000);
	};

	// ---- 阶段二：接收数据 ----
	ws.onmessage = (e) => {
		const msg = JSON.parse(e.data);

		if (msg.type === "token") {
			console.log("3. token：", msg.text, "| seq =", msg.seq);
		} else if (msg.type === "pong") {
			console.log("   心跳 pong 已收到");
		} else if (msg.type === "done") {
			console.log("4. done 事件");
			manualClose = true; // 标记主动关闭，避免触发重连
			ws.close(1000, "done");
		}
	};

	// ---- 阶段三：关闭 ----
	ws.onclose = (e) => {
		console.log(
			"5. onclose：code =",
			e.code,
			"| reason =",
			e.reason,
			"| wasClean =",
			e.wasClean
		);
		clearInterval(heartbeatTimer);

		if (manualClose) {
			console.log("   主动关闭，不再重连");
			return;
		}

		// 非主动关闭 → 指数退避重连
		const delay =
			Math.min(1000 * 2 ** reconnectAttempts, 30000) +
			Math.random() * 1000; // 抖动，防重连风暴
		reconnectAttempts++;
		console.log(
			`   将在 ${Math.round(delay)}ms 后第 ${reconnectAttempts} 次重连`
		);
		setTimeout(connect, delay);
	};

	// ---- 错误 ----
	ws.onerror = (err) => {
		console.log("!! onerror：", err.message);
		// 注意：onerror 之后通常紧跟着 onclose，重连逻辑写在 onclose 里即可
	};
}

connect();
```

### 输出数据

```
1. 创建 WebSocket，readyState = 0
2. onopen：连接已建立，readyState = 1
3. token：第1段 | seq = 1
4. token：第2段 | seq = 2
5. token：第3段 | seq = 3
6. done 事件
7. onclose：code = 1000 | reason = normal | wasClean = true
   主动关闭，不再重连
```

### 异常分支的时序

假设服务端在第 2 条之后崩溃：

```
1. 创建 WebSocket，readyState = 0
2. onopen，readyState = 1
3. token：第1段
4. token：第2段
!! onerror
5. onclose：code = 1006 | wasClean = false   ← 1006 表示异常断开
   将在 1000ms 后第 1 次重连
   （服务端重启后）
6. 创建 WebSocket，readyState = 0
7. onopen，readyState = 1
   （注意：漏掉的第3段不会自动补发，除非自己实现了 seq 握手补发）
```

### WebSocket 心跳

WebSocket 有协议层 ping/pong，但浏览器端的 WebSocket API 不能主动发送底层 ping 帧。

所以前端通常用业务心跳：

```js
// 启动应用层心跳（WebSocket 浏览器 API 不支持协议层 ping）
heartbeatTimer = setInterval(() => {
	if (ws.readyState === WebSocket.OPEN) {
		ws.send(JSON.stringify({ type: "ping" }));
	}
}, 30000);
```


## **三、SSE vs WebSocket**

> SSE 是基于 HTTP 的服务端单向推送。WebSocket 是独立协议的双向长连接。

对比表：

| 维度         | SSE                           | WebSocket                                          |
| ------------ | ----------------------------- | -------------------------------------------------- |
| 通信方向     | 服务端 -> 客户端              | 客户端 <-> 服务端                                  |
| 协议基础     | HTTP                          | WebSocket 协议，先 HTTP Upgrade                    |
| 浏览器 API   | `EventSource`                 | `WebSocket`                                        |
| 数据格式     | UTF-8 文本                    | 文本或二进制                                       |
| 自动重连     | 浏览器原生支持                | 需要自己实现                                       |
| 心跳         | 一般用注释行或空事件          | ping/pong 或业务心跳                               |
| 连接复杂度   | 简单                          | 更复杂                                             |
| 代理兼容性   | 通常更友好                    | 某些代理、网关需要额外配置                         |
| 适合场景     | 通知、日志、AI 输出、状态推送 | 聊天、协作、游戏、双向实时交互                     |
| 请求方式     | 原生 `EventSource` 只支持 GET | 建立连接后任意双向消息                             |
| 自定义请求头 | 原生 `EventSource` 不方便     | 可以在握手阶段通过协议或 query/cookie 处理         |
| 二进制       | 不支持原生二进制              | 支持 ArrayBuffer、Blob                             |
| HTTP/2 兼容  | 可以跑在 HTTP/2 上            | WebSocket over HTTP/2 有额外机制，实际支持依赖环境 |

**六、AI 流式输出实现**

AI 流式输出就是一个非常典型的流式响应场景。

用户输入 prompt 后，服务端调用模型接口。模型不是等完整答案生成完才返回，而是一边生成 token，一边把 token 推给服务端。服务端再把 token 转发给浏览器。

整体链路：

```
用户输入
  |
前端 fetch/EventSource
  |
你的服务端
  |
大模型 API 流式响应
  |
你的服务端逐块转发
  |
前端逐字/逐段渲染
```

常见实现有两种：

---

**方案一：SSE 实现 AI 流式输出**

前端：

```
const es = new EventSource('/api/chat-stream?prompt=hello')

let answer = ''

es.onmessage = (event) => {
  if (event.data === '[DONE]') {
    es.close()
    return
  }

  const chunk = JSON.parse(event.data)
  answer += chunk.delta
  render(answer)
}
```

服务端伪代码：

```
app.get('/api/chat-stream', async (req, res) => {
  const prompt = req.query.prompt

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  const aiStream = await callAI({ prompt, stream: true })

  for await (const chunk of aiStream) {
    const delta = chunk.delta || ''

    res.write(`data: ${JSON.stringify({ delta })}\n\n`)
  }

  res.write('data: [DONE]\n\n')
  res.end()
})
```

优点：

```
实现简单
天然适合服务端推 token
浏览器支持自动重连
调试方便
和 HTTP 基础设施兼容好
```

缺点：

```
原生 EventSource 只支持 GET
不方便传复杂 body
不方便设置自定义 header
只支持服务端到客户端单向推送
```

如果 prompt 很长，或者你需要 POST body，可以用 `fetch + ReadableStream`，而不是原生 `EventSource`。

---

**方案二：fetch + ReadableStream**

前端：

```
const response = await fetch('/api/chat-stream', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    messages: [
      { role: 'user', content: '介绍一下 SSE' }
    ]
  })
})

const reader = response.body.getReader()
const decoder = new TextDecoder('utf-8')

let answer = ''

while (true) {
  const { done, value } = await reader.read()

  if (done) break

  const text = decoder.decode(value, { stream: true })
  answer += text
  render(answer)
}
```

这种方式底层也是 HTTP 流，只是不一定使用标准 SSE 格式。

服务端可以直接写文本：

```
res.write('你好')
res.write('，这是')
res.write('流式输出')
res.end()
```

也可以写 SSE 格式：

```
data: {"delta":"你好"}

data: {"delta":"，这是"}
```

使用 `fetch` 的优点是：

```
支持 POST
支持自定义 header
支持复杂 JSON body
更适合真实 AI Chat 接口
```

缺点是：

```
没有 EventSource 原生自动重连
需要自己解析流格式
需要自己处理中断、错误、重试
```

实际项目里，AI 对话更常用：

```
POST /api/chat
fetch + ReadableStream
```

而不是：

```
GET /api/chat-stream?prompt=xxx
EventSource
```

---

**AI 流式渲染的关键细节**

前端不能每收到一个字符就疯狂 setState，否则可能造成渲染压力。

可以做节流：

```
let buffer = ''
let scheduled = false

function appendDelta(delta) {
  buffer += delta

  if (!scheduled) {
    scheduled = true

    requestAnimationFrame(() => {
      render(buffer)
      scheduled = false
    })
  }
}
```

React 里可以这么处理：

```
const [content, setContent] = useState('')
const contentRef = useRef('')

function append(delta) {
  contentRef.current += delta

  requestAnimationFrame(() => {
    setContent(contentRef.current)
  })
}
```

还要考虑取消生成：

```
const controller = new AbortController()

fetch('/api/chat', {
  method: 'POST',
  signal: controller.signal,
  body: JSON.stringify(data)
})

// 用户点击停止
controller.abort()
```

服务端也要监听客户端断开，及时停止调用模型，避免浪费 token：

```
req.on('close', () => {
  abortAIRequest()
})
```

---

**真实业务里的设计建议**

如果你做 AI Chat，我建议：

```
客户端提交问题：POST /api/chat
服务端返回流：ReadableStream 或 SSE 格式
前端用 fetch 读取 response.body
用户点停止：AbortController
服务端监听断开：终止模型请求
消息落库：完整回复完成后保存，或边生成边追加
错误处理：用特殊事件或 JSON chunk 返回
```

流式数据可以定义成这种协议：

```
{ "type": "delta", "content": "你好" }
{ "type": "delta", "content": "，我是 AI" }
{ "type": "tool_call", "name": "search", "args": {} }
{ "type": "error", "message": "请求失败" }
{ "type": "done" }
```

如果用 SSE 格式：

```
event: delta
data: {"content":"你好"}

event: delta
data: {"content":"，我是 AI"}

event: done
data: {}
```

前端就可以按事件类型处理，而不是只拼字符串。

---

**你需要重点掌握的知识地图**

建议你按这个顺序深入：

1. HTTP 长连接、短连接、keep-alive
2. HTTP chunked transfer encoding
3. SSE 协议格式：`data`、`event`、`id`、`retry`
4. `EventSource` API 和自动重连
5. WebSocket 握手、frame、ping/pong、close code
6. 前端 WebSocket 重连、心跳、消息队列
7. `fetch` + `ReadableStream`
8. `TextDecoder` 流式解码
9. AI token 流式输出协议设计
10. Nginx、CDN、网关对流式响应的缓冲问题

最后给你一个面试级总结：

```
SSE 适合服务端单向、低复杂度、文本流式推送，AI 输出、通知、日志都很合适。
WebSocket 适合双向、高频、低延迟交互，例如聊天、协作、游戏。
AI 流式输出本质是服务端把模型生成的 token 通过 HTTP 流持续写给浏览器，前端用 EventSource 或 fetch stream 边读边渲染。
```

如果你想真正吃透这块，下一步建议重点学 `fetch + ReadableStream`，因为现代 AI Chat 前端基本绕不开它。
