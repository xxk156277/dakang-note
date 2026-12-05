
## 一、一句话定位

**EventSource** 是浏览器提供的 **Server-Sent Events（SSE）** 客户端 API：用 **单向、长连接的 HTTP** 让服务端持续向页面推送文本事件。协议在 HTML 标准里，MIME 类型是 `text/event-stream`。

面试时要能分清三层：

| 层级 | 是什么 |
|------|--------|
| **SSE 协议** | HTTP 上的事件流格式（`data:`、`event:`、`\n\n` 分隔） |
| **EventSource** | 浏览器封装好的 SSE 客户端（自动重连、`Last-Event-ID` 等） |
| **手写解析** | 用 `fetch` + `ReadableStream` 自己按 SSE 格式拆帧（你项目里就是这种） |

---

## 二、SSE 协议（EventSource 底层在吃什么）

### 2.1 响应头（服务端必须）

```http
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

- 必须是 **UTF-8 文本流**，不能走 gzip 缓冲把事件攒在一起（生产常加 `X-Accel-Buffering: no` 关 Nginx 缓冲）。
- 连接保持打开，服务端用 `res.write()` 不断写，最后用 `res.end()` 关闭。

你项目里的写法：

```98:106:apps/server/index.ts
            // 定义SSE的返回头
            res.writeHead(200, {
                'Content-Type': 'text/event-stream;charset=utf-8',
                'Cache-Control': 'no-cache no-transform',
                'Connection': 'keep-alive',
                'X-Access-Buffering': 'no',
                ...corsHeaders()
            })
```

### 2.2 消息格式（一个「事件」）

字段用 `\n` 分行，**两个换行 `\n\n` 表示一条事件结束**：

```
event: agent
data: {"type":"token","text":"你好"}

```

常见字段：

| 字段       | 含义                                |
| -------- | --------------------------------- |
| `data:`  | 载荷，可多行（每行一个 `data:`，客户端用 `\n` 拼接） |
| `event:` | 自定义事件名，默认是 `message`              |
| `id:`    | 事件 ID，断线重连时浏览器会带 `Last-Event-ID`  |
| `retry:` | 建议重连间隔（毫秒）                        |
| `:` 开头   | **注释**，用于心跳/建连探测，不触发 `onmessage`  |

心跳示例（你项目）：

```106:116:apps/server/index.ts
            res.write(':ok\n\n')
            // ...
            const heartbeat = setInterval(() => {
                try {
                    res.write(':ping\n\n')
                } catch (error) {
```

前端手写解析时通常会 `if (line.startsWith(':')) continue` 忽略注释行——和你 `Api.ts` 里的逻辑一致。

### 2.3 与 JSON 行流、chunked 的区别

- **SSE**：有明确帧边界（`\n\n`）、有 `event`/`id` 语义、浏览器原生支持重连。
- **纯 chunked JSON 行**：每行一个 JSON，没有标准事件类型，要自己定义。
- **NDJSON**：换行分隔 JSON，也不是 SSE，没有 `event:` 字段。

---

## 三、EventSource API（面试常考属性/方法）

### 3.1 构造与连接

```javascript
const es = new EventSource('/api/stream', { withCredentials: true });
```

- **只支持 GET**，不能 POST body（这是 SSE 最大局限之一）。
- 默认 **同源**；跨域要服务端 CORS，且 `withCredentials` 时不能 `Access-Control-Allow-Origin: *`。
- 连接建立后触发 `open`，收到默认事件触发 `message`。

### 3.2 核心属性

| 属性 | 值 | 含义 |
|------|-----|------|
| `readyState` | `0` CONNECTING | 连接中 |
| | `1` OPEN | 已连接 |
| | `2` CLOSED | 已关闭（`close()` 或致命错误） |
| `url` | string | 请求 URL |
| `withCredentials` | boolean | 是否带 cookie |

### 3.3 事件监听

```javascript
es.onmessage = (e) => { console.log(e.data); };           // 无 event: 或 event: message
es.addEventListener('agent', (e) => { ... });             // event: agent
es.onerror = () => { /* 会自动重连，除非 readyState === CLOSED */ };
es.close();  // 客户端主动断开，不再重连
```

`MessageEvent` 上常用字段：

- `data`：字符串（多个 `data:` 行已用 `\n` 拼好）
- `lastEventId`：对应服务端的 `id:`（重连关键）
- `origin`：事件来源源

### 3.4 自动重连（高频考点）

- 连接断开后，浏览器会 **自动重试**（除非调了 `close()`）。
- 重连请求会带请求头：`Last-Event-ID: <上次收到的 id>`，服务端可按 ID **续传**（需自己实现存储/游标）。
- 服务端可发 `retry: 3000\n\n` 建议 3 秒后再连。
- `onerror` 在重连过程中会反复触发，不要把它当成「致命错误」的唯一信号。

### 3.5 限制（必背）

1. **仅 GET**，带 body 的聊天 POST 不能直接用 EventSource。
2. **文本 only**（`data` 是字符串；二进制要用 WebSocket 或 fetch stream）。
3. **单向**：客户端→服务端要另开 HTTP 请求。
4. **HTTP/1.1 连接数**：同域 6 个连接上限，多 Tab 多 SSE 会抢连接（HTTP/2 多路复用可缓解）。
5. **部分代理/老旧 CDN** 会缓冲 `text/event-stream`，需关缓冲。

---

## 四、与 WebSocket / 长轮询 / fetch 流对比（标准面试题）

| 维度          | EventSource (SSE)     | WebSocket   | 长轮询      | fetch + ReadableStream |
| ----------- | --------------------- | ----------- | -------- | ---------------------- |
| 方向          | 服务端→客户端               | 双向          | 伪推送      | 任意（看你怎么读 body）         |
| 协议          | HTTP                  | 独立 ws/wss   | HTTP     | HTTP                   |
| 方法          | 仅 GET                 | 握手后帧        | GET/POST | GET/POST 均可            |
| 浏览器 API     | 原生、自动重连               | 原生          | 无        | 手动解析、手动重连              |
| 数据类型        | 文本                    | 文本/二进制      | 任意       | 任意                     |
| 代理/firewall | 友好（就是 HTTP）           | 有时被拦        | 友好       | 友好                     |
| 适用场景        | 通知、日志、AI token 流（只下推） | 聊天室、游戏、协作编辑 | 兼容老环境    | **POST 流式**（如你的 chat）  |

**选型口诀**：

- 只要 **服务端推、GET 够用** → EventSource 最省事。
- 要 **POST 发 prompt + 流式收 token** → fetch stream 或 WebSocket（你选了前者）。
- 要 **双向、低延迟、二进制** → WebSocket。

---

## 五、服务端实现要点（结合你项目）

发送函数模式：

``` js
const send = (event: string, data: unknown) => {
	res.write(`event:${event}\ndata:${JSON.stringify(data)}\n\n`)
}
```

注意规范细节（面试加分）：

- 规范允许 `event: agent` 或 `event:agent`（冒号后可无空格）；你写的是 `event:${event}`，与手写解析里 `line.slice(6).trim()` 兼容。
- `data` 里若有换行，应拆成多行 `data:`，否则单帧会被截断。
- 结束时要 `res.end()`，否则客户端一直等下一帧。
- 客户端断开：`req.on('close')` 里清定时器、停上游 LLM，避免泄漏。

你前端 **没有用 EventSource**，而是用 `fetch` POST + 按 `\n\n` 拆帧：

```js
    const res = await fetch(`/api/sessions/${sessionId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
        signal,
    });
```

原因很实际：**聊天要 POST body**，EventSource 做不到；`AbortSignal` 取消也更直接

---

## 六、高频面试追问 & 参考答案

**1. SSE 和 WebSocket 怎么选？**  
单向推送、基于 HTTP、要自动重连 → SSE/EventSource。双向、二进制、强实时 → WebSocket。

**2. EventSource 断线后会发生什么？**  
进入 CONNECTING，按 `retry` 或默认间隔重连；若之前有 `id:`，请求带 `Last-Event-ID`，服务端可续传（需实现）。

**3. 为什么很多 AI 聊天不用 EventSource？**  
因为要 **POST 大 prompt**、要带 **Authorization header**、要 **Abort 取消**；EventSource 只有 GET，header 也受限（只能用 cookie 或 query 传参，有安全顾虑）。

**4. `\n\n` 拆帧时缓冲区为什么要留着尾巴？**  
TCP chunk 不一定对齐事件边界；你代码里 `buf` 累加、找到 `\n\n` 再切，是标准做法，否则半包 JSON 会 parse 失败。

**5. 为什么先发 `:ok\n\n`？**  
注释帧让客户端尽快知道「流已建立」；部分中间件看到首字节才刷新缓冲。也用于 **心跳**（`:ping`）防止 idle 超时断开。

**6. SSE 能跨域吗？**  
可以，需 CORS；带 cookie 时 `withCredentials: true` 且不能用 `*` origin。

**7. 同一页面开多个 EventSource 有什么问题？**  
HTTP/1.1 下同域连接数限制（约 6），可能阻塞其他请求；HTTP/2 同 host 多路复用更好。

**8. `data: [DONE]` 是 SSE 标准吗？**  
不是。是 OpenAI 等 API 的约定；SSE 标准只定义格式，不定义语义。

**9. EventSource 的 `onerror` 和自定义 `event: error` 冲突吗？**  
DOM 的 `error` 事件是连接级；自定义 `event: error` 要用 `addEventListener('error', ...)` 会 **与连接错误同名**，实际项目常改名叫 `app-error` 或用手写解析区分。

**10. 生产环境 SSE 还要注意什么？**  
关代理缓冲、心跳、客户端断开时停写、限流、鉴权（GET 用 token 要小心泄露到 URL/日志）、连接超时与重连风暴。

---

## 八、知识脉络（面试 30 秒版）

> **EventSource** 是浏览器对 **SSE（`text/event-stream`）** 的封装：长连接、服务端单向推、按 `\n\n` 分帧，支持 `event`/`id`/`retry` 和 **自动重连**。只适合 **GET**。要 POST、自定义取消、或和现有 REST 统一时，常用 **fetch + ReadableStream 手写 SSE 解析**——协议仍是 SSE，只是不用 EventSource 这个类。和 WebSocket 比，SSE 更简单、走 HTTP，但 **不能双向、不能二进制**。

你当前仓库正好是「**SSE 协议 + fetch 手写客户端**」的典型生产形态；面试时把「为什么不用 EventSource」讲清楚，比只会背 API 更有说服力。

如果你想，我可以再补一版：**把你这套 `streamChat` 改成 EventSource 的架构草图**（先 POST 再 GET 订阅），或出一组 **模拟面试问答** 让你练口述。



### SSE
Server-Sent Events

用生活类比：
和外卖员通电话，有以下几种情况
1. 普通HTTP：下单完通电话，电话挂断后外卖员一次性把所有外卖都送到
2. webSocket：双方不挂电话，一直聊天
3. SSE：电话不挂，外卖员持续送菜过来，但你不能说话

```js
HTTP/1.1 200 OK
Content-Type:text/event-stream

event:agent
data:{"type":"text_delta","delta":"你"}

event:agent
data:{"type":"text_delta","delta":"好"}

event:done
data:{}

```

### Node Streams / async iterator

生活类比：下载一个10g电影
1. buffer： 下载完整文件后再播放，内存爆炸
2. 流式：边下边播->一直用一小块内存

```js
// 例1: 读fetch的响应体 前后通用
const res = await fetch('https://api.deepseek.com/...')
const reader = res.body!.getReader

while(true){
	const {data,value} = await reader.read()
	if(done){
		break
	}
	console.log(value)
}

// 例2: 读http请求体
for await(const chunk of req){ //reg是一个流
	console.log(chunk)
}
```
