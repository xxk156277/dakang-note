
### 一、SSE 原理

SSE，全称是 `Server-Sent Events`，中文可以理解为“服务器推送事件”。

它的核心特点是：

```
客户端发起一个 HTTP 请求
服务端不立刻结束响应
服务端持续往这个响应里写入文本数据
浏览器边接收边触发 message 事件
```

也就是说，SSE 本质上还是 HTTP，只是这个 HTTP 响应是一个“长时间不关闭的流”。

前端使用方式：

```
const eventSource = new EventSource('/api/stream')

eventSource.onmessage = (event) => {
  console.log(event.data)
}

eventSource.onerror = (err) => {
  console.log('SSE error', err)
}
```

服务端返回的响应头通常是：

```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

服务端返回的数据格式是纯文本协议：

```
data: hello

data: world
```

注意，每条消息后面需要两个换行：

```
data: xxx\n\n
```

也可以带事件名：

```
event: update
data: {"price": 100}
```

前端监听：

```
eventSource.addEventListener('update', (event) => {
  console.log(JSON.parse(event.data))
})
```

还可以带 `id`：

```
id: 1001
data: first message

id: 1002
data: second message
```

浏览器会记住最后一次收到的 `id`，断线重连时通过 `Last-Event-ID` 请求头告诉服务端。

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

它是单向通信：服务端 -> 客户端。

客户端如果要发消息，仍然需要另外发普通 HTTP 请求，比如 `fetch('/api/send')`。

---

### 二、WebSocket 原理

WebSocket 是一种全双工通信协议。

它一开始通过 HTTP 发起握手请求：

```
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: xxx
Sec-WebSocket-Version: 13
```

服务端同意升级后返回：

```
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

前端使用方式：

```js
const socket = new WebSocket('wss://example.com/chat')

socket.onopen = () => {
  socket.send(JSON.stringify({ type: 'join', roomId: '100' }))
}

socket.onmessage = (event) => {
  console.log('message:', event.data)
}

socket.onerror = (err) => {
  console.log('error:', err)
}

socket.onclose = () => {
  console.log('closed')
}
```

WebSocket 发送的不再是 HTTP 文本流，而是 WebSocket frame。

它支持：

```
文本帧
二进制帧
ping/pong 控制帧
close 帧
分片帧
```

真实业务里常用的是 JSON 消息：

```
socket.send(JSON.stringify({
  type: 'message',
  payload: {
    text: 'hello'
  }
}))
```

服务端推给前端：

```
{
  "type": "new_message",
  "payload": {
    "user": "Tom",
    "text": "hi"
  }
}
```

WebSocket 适合高频、双向、低延迟场景，比如：

```
在线聊天
协同编辑
实时游戏
交易行情
实时监控大屏
多人白板
音视频信令
```

---

**三、SSE vs WebSocket**

可以先记一句话：

```
SSE 是基于 HTTP 的服务端单向推送。
WebSocket 是独立协议的双向长连接。
```

对比表：

|维度|SSE|WebSocket|
|---|---|---|
|通信方向|服务端 -> 客户端|客户端 <-> 服务端|
|协议基础|HTTP|WebSocket 协议，先 HTTP Upgrade|
|浏览器 API|`EventSource`|`WebSocket`|
|数据格式|UTF-8 文本|文本或二进制|
|自动重连|浏览器原生支持|需要自己实现|
|心跳|一般用注释行或空事件|ping/pong 或业务心跳|
|连接复杂度|简单|更复杂|
|代理兼容性|通常更友好|某些代理、网关需要额外配置|
|适合场景|通知、日志、AI 输出、状态推送|聊天、协作、游戏、双向实时交互|
|请求方式|原生 `EventSource` 只支持 GET|建立连接后任意双向消息|
|自定义请求头|原生 `EventSource` 不方便|可以在握手阶段通过协议或 query/cookie 处理|
|二进制|不支持原生二进制|支持 ArrayBuffer、Blob|
|HTTP/2 兼容|可以跑在 HTTP/2 上|WebSocket over HTTP/2 有额外机制，实际支持依赖环境|

选择建议：

如果你只是要服务端持续推送数据给前端，用 SSE。

例如：

```
AI 流式输出
构建日志
系统通知
订单状态更新
股票价格展示
任务进度
```

如果你需要客户端和服务端频繁双向互动，用 WebSocket。

例如：

```
聊天室
协同文档
实时画板
在线游戏
多人编辑
实时控制台
```

AI 流式输出通常首选 SSE，因为模型生成是典型的“服务端持续吐 token，客户端展示”的单向流。

---

### 四、SSE 自动重连机制

SSE 的一个强大点是：浏览器会自动重连。

当连接断开时，`EventSource` 会自动再次请求原来的 URL。

```
const es = new EventSource('/api/stream')

es.onerror = () => {
  console.log('连接异常，浏览器会自动重连')
}
```

服务端可以通过 `retry` 指定重连间隔：

```
retry: 3000
data: connected
```

意思是断线后大约 3 秒重连。

如果服务端发送了 `id`：

```
id: msg-001
data: hello

id: msg-002
data: world
```

浏览器断线重连时会带上：

```
Last-Event-ID: msg-002
```

服务端可以根据这个 ID 决定从哪里继续推。

这在消息流、通知流、任务进度里很有用。

不过注意几个点：

1. SSE 自动重连不是“断点续传”的完整方案，它只是带上最后事件 ID。
2. 服务端必须自己实现根据 `Last-Event-ID` 补发消息。
3. 如果服务端消息没有持久化，断线期间的数据可能丢失。
4. 如果服务端主动返回非 200、错误头、鉴权失败，浏览器行为需要单独处理。

关闭 SSE：

```
es.close()
```

这会主动断开，并且不会继续自动重连。

---

### 五、心跳机制

实时连接最大的问题之一是：你以为连接还活着，其实中间代理、网关、负载均衡、移动网络已经把它断了。

所以需要心跳。

心跳的目标不是传业务数据，而是确认连接还活着，或者防止连接长时间空闲被中间层关闭。

---

**SSE 心跳**

SSE 里最常见的是发送注释行：

```
: ping
```

SSE 协议里，以 `:` 开头的是注释，浏览器不会触发 `message` 事件，但可以让连接保持活跃。

服务端可以每 15 到 30 秒发一次：

```
: heartbeat
```

Node 示例：

```
app.get('/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  const timer = setInterval(() => {
    res.write(': heartbeat\n\n')
  }, 15000)

  req.on('close', () => {
    clearInterval(timer)
  })
})
```

如果你希望前端能感知心跳，也可以发业务事件：

```
event: heartbeat
data: {"time": 1710000000000}
```

前端：

```
es.addEventListener('heartbeat', (event) => {
  console.log('heartbeat', event.data)
})
```

---

**WebSocket 心跳**

WebSocket 有协议层 ping/pong，但浏览器端的 WebSocket API 不能主动发送底层 ping 帧。

所以前端通常用业务心跳：

```
const socket = new WebSocket('wss://example.com/ws')

let heartbeatTimer = null

socket.onopen = () => {
  heartbeatTimer = setInterval(() => {
    socket.send(JSON.stringify({ type: 'ping', ts: Date.now() }))
  }, 15000)
}

socket.onmessage = (event) => {
  const msg = JSON.parse(event.data)

  if (msg.type === 'pong') {
    console.log('server alive')
  }
}

socket.onclose = () => {
  clearInterval(heartbeatTimer)
}
```

服务端收到：

```
{ "type": "ping" }
```

返回：

```
{ "type": "pong" }
```

更完整的 WebSocket 心跳还会做超时判断：

```
let lastPongAt = Date.now()

socket.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  if (msg.type === 'pong') {
    lastPongAt = Date.now()
  }
}

setInterval(() => {
  if (Date.now() - lastPongAt > 45000) {
    socket.close()
  }
}, 5000)
```

然后再配合重连机制。

---

### 六、AI 流式输出实现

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


### 7、`fetch + ReadableStream`

- `fetch` 流式响应原理
- `ReadableStream` 是什么
- `reader.read()` 如何逐块读取数据
- `TextDecoder` 如何处理 UTF-8 分片
- 和 SSE 的区别
- 在 AI 流式输出里的完整实现
- 中断请求：`AbortController`
- 流式渲染性能优化

这块可以放在 SSE 和 AI 流式输出之间，因为它是现代 AI Chat 前端里非常常用的实现方式。

更新后的结构建议是：

```
#### 5、SSE、WebSocket 和流式通信

- SSE 原理
- WebSocket 原理
- SSE vs WebSocket
- SSE 自动重连机制
- 心跳机制
- fetch + ReadableStream
- AI 流式输出实现
```

一句话定位：

```
SSE 是浏览器封装好的服务端事件流。
fetch + ReadableStream 是更底层、更灵活的 HTTP 流式读取方式。
WebSocket 是双向实时通信协议。
```

对于 AI 流式输出，真实项目里更推荐重点掌握：

```
POST 请求 + fetch + ReadableStream + AbortController
```

因为它支持复杂请求体、自定义 header、用户中断生成，也更贴近 ChatGPT 类产品的前端实现。