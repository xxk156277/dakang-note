
WebSocket 是一种在单个 TCP 连接上进行全双工通信的网络协议。与传统的 HTTP 协议不同，WebSocket 允许客户端和服务器之间实时地双向通信，而不需要频繁地发起请求和响应。

以下是 WebSocket 的一些关键特点和用途：

1. **全双工通信：** WebSocket 允许客户端和服务器之间同时进行双向通信，客户端可以发送消息给服务器，服务器也可以主动向客户端推送消息，实现实时性通信。
2. **持久连接：** WebSocket 连接一旦建立，会保持持久连接，不需要每次通信都重新建立连接，这减少了连接和关闭的开销。
3. **低延迟：** 由于连接是持久的，消息传递的延迟相对较低，适用于实时应用场景，如聊天应用、实时游戏等。
4. **较小的数据帧开销：** WebSocket 的数据帧相对于 HTTP 请求和响应的开销要小，因为不需要像 HTTP 那样包含大量的头信息。
5. **跨域支持：** 与普通的 HTTP 请求不同，WebSocket 允许跨域通信，但仍然需要服务器端支持 CORS。
6. **应用场景：** WebSocket 适用于需要实时性交互的应用，如在线聊天、多人实时游戏、实时数据监控、推送通知等。

### WebSocket

WebSocket 是一种浏览器和服务端之间的**全双工通信协议**。
普通 HTTP 一般是：

```text
客户端请求 -> 服务端响应
```

服务端不能随时主动给客户端发消息。
WebSocket 建立连接后是：

```text
客户端 <-> 服务端
```

双方都可以随时发消息，适合实时场景。

**WebSocket 基础流程**

1. 前端通过 `new WebSocket(url)` 建立连接。
2. 连接成功后触发 `onopen`。
3. 收到服务端消息触发 `onmessage`。
4. 连接出错触发 `onerror`。
5. 连接关闭触发 `onclose`。
6. 前端通过 `send()` 给服务端发消息。
7. 前端通过 `close()` 主动关闭连接。

**基础使用**

```js
const socket = new WebSocket("ws://localhost:3000/ws");

socket.onopen = () => {
	console.log("WebSocket 连接成功");

	socket.send(
		JSON.stringify({
			type: "message",
			content: "hello",
		})
	);
};

socket.onmessage = (event) => {
	const data = JSON.parse(event.data);

	console.log("收到服务端消息:", data);
};

socket.onerror = (error) => {
	console.log("WebSocket 出错:", error);
};

socket.onclose = (event) => {
	console.log("WebSocket 连接关闭:", event.code, event.reason);
};
```

**发送消息**

```js
socket.send(
	JSON.stringify({
		type: "chat",
		content: "你好",
	})
);
```

注意：`send` 之前最好判断连接状态。

```js
if (socket.readyState === WebSocket.OPEN) {
	socket.send("hello");
}
```

**关闭连接**

```js
socket.close();
```

也可以带关闭码和原因：

```js
socket.close(1000, "normal close");
```

**readyState 状态**

```js
WebSocket.CONNECTING; // 0，连接中
WebSocket.OPEN; // 1，已连接
WebSocket.CLOSING; // 2，关闭中
WebSocket.CLOSED; // 3，已关闭
```

常用判断：

```js
if (socket.readyState === WebSocket.OPEN) {
	socket.send("message");
}
```

**ws 和 wss 区别**

```text
ws://   非加密 WebSocket
wss://  加密 WebSocket，类似 HTTPS
```

线上环境一般使用：

```js
const socket = new WebSocket("wss://example.com/ws");
```

**面试标准回答**
可以这样说：

> WebSocket 是一种基于 TCP 的全双工通信协议。它通过 HTTP Upgrade 完成握手，连接建立后客户端和服务端都可以主动发送消息。相比 HTTP 轮询，WebSocket 延迟更低、实时性更好，适合聊天、通知、协作、行情、游戏等场景。前端使用 `new WebSocket(url)` 建立连接，通过 `onopen`、`onmessage`、`onerror`、`onclose` 监听状态，通过 `send` 发送消息，通过 `close` 关闭连接。

### socket.io-client

`socket.io-client` 是 Socket.IO 在浏览器或 Node 客户端使用的 SDK。
它不是原生 WebSocket，而是一个**实时通信库的客户端封装**。
你可以理解成：

```text
WebSocket = 浏览器原生协议能力
socket.io-client = 基于 WebSocket 等传输方式封装出来的实时通信客户端库
```

**它解决什么问题**
原生 WebSocket 只提供很基础的能力：

```js
const socket = new WebSocket(url);
socket.send("hello");
socket.onmessage = () => {};
```

但实际项目还需要：

- 自动重连
- 心跳检测
- 事件名通信
- 房间 room
- 命名空间 namespace
- 连接状态管理
- 降级传输，比如 WebSocket 不可用时用 HTTP long polling
- 服务端和客户端统一事件模型
    `socket.io-client` 就是帮你封装这些能力。

**基础使用**

```bash
npm install socket.io-client
```

```js
import { io } from "socket.io-client";

const socket = io("https://example.com");

socket.on("connect", () => {
	console.log("连接成功", socket.id);
});

socket.emit("chat message", {
	content: "hello",
});

socket.on("chat message", (data) => {
	console.log("收到消息", data);
});

socket.on("disconnect", () => {
	console.log("连接断开");
});
```

它的通信方式更像“事件总线”：

```js
socket.emit("eventName", data);
socket.on("eventName", callback);
```

**和 WebSocket 的区别**

原生 WebSocket：

```js
socket.send(JSON.stringify({ type: "chat", content: "hello" }));
```

Socket.IO：

```js
socket.emit("chat", { content: "hello" });
```

区别：

```text
WebSocket 是协议
Socket.IO 是库

WebSocket 浏览器原生支持
Socket.IO 需要客户端和服务端都使用 Socket.IO

WebSocket 只提供基础收发
Socket.IO 提供自动重连、心跳、事件名、房间、命名空间等能力
```

**一个重要面试点**

`socket.io-client` 不能直接连接普通 WebSocket 服务端。
也就是说，这样不一定能连：

```js
const socket = io("wss://example.com/ws");
```

除非服务端也是 Socket.IO 协议。

因为 Socket.IO 有自己的握手、心跳、事件封装和消息格式。它底层可以使用 WebSocket，但它不是“裸 WebSocket”。

面试可以这样答：

> `socket.io-client` 是 Socket.IO 的客户端库，用来实现实时双向通信。它底层可以使用 WebSocket，也可以降级到 HTTP long polling，并且封装了自动重连、心跳、事件通信、房间、命名空间等能力。它和原生 WebSocket 最大区别是：WebSocket 是协议，Socket.IO 是一套客户端和服务端都要配合使用的实时通信框架，不能直接拿 Socket.IO 客户端去连接普通 WebSocket 服务端。


我项目里用的是 socket.io-client 的 io，没有直接操作原生 WebSocket。选择它主要是因为它封装了自动重连、心跳、事件通信和降级能力。业务上我们通过 emit 发送事件，通过 on 监听服务端推送，比如消息增量、任务状态、完成事件等。它和 WebSocket 的关系是：WebSocket 是底层协议，Socket.IO 是上层实时通信框架，底层可以走 WebSocket，但客户端和服务端必须都遵循 Socket.IO 协议。实际使用中我会注意连接生命周期管理，组件卸载时移除监听，避免重复监听和内存泄漏。