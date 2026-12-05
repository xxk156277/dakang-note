
## 一、它是什么

**`fetchEventSource`** 来自微软开源包 **`@microsoft/fetch-event-source`**（仓库 [Azure/fetch-event-source](https://github.com/Azure/fetch-event-source)），不是浏览器原生 API。

定位：**用 `fetch` 消费 SSE（`text/event-stream`），同时保留 Fetch 的全部能力**（POST、自定义 Header、`AbortSignal`、自定义 `fetch` 实现等），并补上 **自动重连、`Last-Event-ID`、页面可见性** 等 EventSource 自带行为。

一句话对比：

| 方案 | 请求方式 | SSE 解析 | 重连 | POST + body |
|------|----------|----------|------|-------------|
| `EventSource` | 仅 GET | 内置 | 内置 | ❌ |
| 手写 `fetch` + `ReadableStream` | 任意 | 自己写 | 自己写 | ✅ |
| **`fetchEventSource`** | 任意 | 库内建 | 可配置 | ✅ |

你项目里的 `streamChat` 属于「手写 fetch」路线，和 `fetchEventSource` 解决的问题高度重合，只是还没用库。

---

## 二、为什么需要它（面试动机题）

原生 **`EventSource`** 有三个硬伤：

1. **只能 GET**，不能 POST JSON（AI 聊天常见「POST prompt + 流式收 token」）。
2. **不能自定义 Header**（如 `Authorization: Bearer ...`），只能靠 cookie 或 URL 传参。
3. **重连策略不可控**，且 Tab 隐藏时浏览器会节流/断开，行为难和业务对齐。

直接用 **`fetch` + reader** 可以 POST，但要自己处理：

- 按 `\n\n` / `\r\n` 拆帧（半包、粘包）
- `event` / `data` / `id` / `retry` 多行拼接
- `Last-Event-ID` 重连
- 重试间隔与致命错误区分
- 页面 `visibilitychange` 时的连接管理

**`fetchEventSource` = 官方认可的「fetch 版 EventSource」样板实现**，把上述逻辑封装成回调式 API。

---

## 三、基本用法

```typescript
import { fetchEventSource } from '@microsoft/fetch-event-source';

const ctrl = new AbortController();

await fetchEventSource('/api/sessions/xxx/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ prompt: '你好' }),
  signal: ctrl.signal,

  onopen(response) {
    // 校验响应，不通过则 throw → 走 onerror / 重试
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  },

  onmessage(ev) {
    // ev: { event, data, id, retry? }
    if (ev.event === 'agent') {
      onEvent(JSON.parse(ev.data));
    }
    if (ev.event === 'done') {
      // 服务端 res.end() 后流结束，Promise 会 resolve
    }
  },

  onclose() {
    // 连接正常结束；若希望「意外断开也重试」，可 throw RetriableError
  },

  onerror(err) {
    // 控制是否重试、间隔多久
    if (err instanceof FatalError) throw err; // 停止，Promise reject
    return 3000; // 3 秒后重连
  },
});

// 用户点停止
ctrl.abort();
```

包名常写作 `fetchEventSource`，面试时说「**微软的 fetch-event-source 库**」即可。

---

## 四、API 详解（`FetchEventSourceInit`）

继承 **`RequestInit`**（与 `fetch` 相同），额外增加 SSE 专用回调：

| 选项               | 类型                                 | 作用                                                           |
| ---------------- | ---------------------------------- | ------------------------------------------------------------ |
| `onopen`         | `(response) => Promise<void>`      | 收到响应后、读 body 前校验；默认检查 `Content-Type` 是否为 `text/event-stream` |
| `onmessage`      | `(ev: EventSourceMessage) => void` | **每一帧** SSE 消息（含自定义 `event:`）                                |
| `onclose`        | `() => void`                       | 流读完且未 abort；可 `throw` 触发重试                                   |
| `onerror`        | `(err) => number \| void`          | 错误与重试策略；`throw` = 致命，停止；`return ms` = 延迟重连                   |
| `openWhenHidden` | `boolean`                          | 默认 `false`：Tab 隐藏会 abort，可见时自动重连                             |
| `fetch`          | 自定义 `fetch`                        | 测试、Node、或带拦截器的封装                                             |

`EventSourceMessage` 结构：

```typescript
interface EventSourceMessage {
  id: string;
  event: string;   // 对应 SSE 的 event: 字段，默认空串（不是 'message' 字符串）
  data: string;    // 多行 data: 已用 \n 拼接
  retry?: number;  // 服务端 retry: 字段
}
```

与原生 `EventSource` 的重要区别（面试常考）：

- 原生 **`onmessage` 只处理默认事件**（无 `event:` 或 `event: message`）。
- **`fetchEventSource` 的 `onmessage` 会收到所有 `event:`**，需在回调里判断 `ev.event`。

---

## 五、内部实现脉络（加分项）

库的核心是三层管道（源码 `parse.ts` + `fetch.ts`）：

```mermaid
flowchart LR
  A[response.body] --> B[getBytes 按 chunk 读]
  B --> C[getLines 按行解析]
  C --> D[getMessages 组装 EventSourceMessage]
  D --> E[onmessage 回调]
```

1. **`getBytes`**：`ReadableStream` → 逐块 `Uint8Array`（与你用的 `reader.read()` 同级）。
2. **`getLines`**：按字节解析 `\r` / `\n` / `\r\n`，处理半行缓冲（比简单 `indexOf('\n\n')` 更贴近规范）。
3. **`getMessages`**：把 `field: value` 行聚合成一条消息；`data` 多行用 `\n` 拼接；空行 `\n\n` 触发 `onmessage`。

**重连机制**：

- 收到 `id:` 时，把 `Last-Event-ID` 写入下次请求的 headers。
- 收到 `retry:` 时更新重试间隔。
- `onerror` 未指定或返回 `undefined` 时，默认 **1 秒后** `setTimeout` 再次 `create()` 发请求。
- 内部每次请求用 **自己的 `AbortController`**；用户传入的 `signal` abort 时 `dispose()` 并 **`resolve()`**（不是 reject），避免把「用户取消」当错误。

**页面可见性**（`openWhenHidden === false` 时）：

- 监听 `visibilitychange`，隐藏时 **abort 当前请求**。
- 再次可见时 **自动 `create()` 重连**（带 `Last-Event-ID`）。

这与「聊天流不应在后台偷偷重连」或「应暂停省流量」的产品需求直接相关，面试可主动提。

---

## 六、错误处理与重试策略（高频）

官方推荐配合两个自定义 Error 类（库不内置，需自己定义）：

```typescript
class RetriableError extends Error {}  // 可重试
class FatalError extends Error {}      // 不可重试
```

典型 `onopen`：

```typescript
async onopen(res) {
  if (res.ok && res.headers.get('content-type')?.includes('text/event-stream')) {
    return; // 正常
  }
  if (res.status >= 400 && res.status < 500 && res.status !== 429) {
    throw new FatalError(); // 4xx 一般不重试（429 可重试）
  }
  throw new RetriableError(); // 5xx / 网络错误 → onerror 里重试
}
```

典型 `onmessage` / `onclose` / `onerror`：

```typescript
onmessage(msg) {
  if (msg.event === 'FatalError') {
    throw new FatalError(msg.data);
  }
},
onclose() {
  throw new RetriableError(); // 若你认为「连接不应被服务端关掉」，可强制重试
},
onerror(err) {
  if (err instanceof FatalError) throw err; // 向上抛出 → Promise reject，停止
  return 5000; // 其它错误 5 秒后重连
},
```

默认行为要记住：

- **`onerror` 不 throw** → 认为可重试，间隔默认 1s（或 `retry:` / 上次 `onerror` 返回值）。
- **`onerror` 里 throw** → 整个 `fetchEventSource` **reject**，不再重连。

---

## 七、与 AbortController 的关系

- 你传入的 **`signal`**：用户 `abort()` 时，库清理定时器、abort 内部请求，Promise **`resolve`**（静默结束，不抛 AbortError 给外层）。
- 库内部的 **`curRequestController`**：用于单次请求与 visibility 切换，与用户 signal 分离。

面试说法：**用户取消走「正常结束」路径，而不是异常路径**，UI 里通常不需要 catch AbortError（与裸 `fetch` 不同）。

---

## 八、对照你项目里的 `streamChat`

你当前实现（简化）：

```34:98:apps/web/Api.ts
    const res = await fetch(`/api/sessions/${sessionId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
        signal,
    });
    // ...
    while (true) {
        const { done, value } = await reader.read()
        // ...
        while ((idx = buf.indexOf('\n\n')) !== -1) {
            // 解析 event: / data:
            if (eventName === 'done') return
            if (eventName === 'agent') onEvent(...)
        }
    }
```

| 维度 | 你的 `streamChat` | `fetchEventSource` |
|------|-------------------|---------------------|
| POST + JSON | ✅ | ✅ |
| `AbortSignal` | ✅，abort → fetch reject | ✅，abort → Promise resolve |
| 解析 | 字符串 `indexOf('\n\n')` | 字节级 `getLines`，兼容 `\r\n` |
| 自定义 `event:` | ✅ 分支处理 | ✅ `ev.event` |
| 自动重连 | ❌ | ✅ 可配置 |
| `Last-Event-ID` | ❌ | ✅ |
| Tab 隐藏行为 | 无特殊处理 | 默认断开并重连 |
| 依赖 | 零 | 需安装 npm 包 |
| 适用场景 | 一次性聊天流，结束即 `done` | 长连接通知、需断线续传 |

你的服务端在 `done` 后 `res.end()`，属于 **有明确终点的流**，一般 **不需要** 库自带的自动重连；用 `fetchEventSource` 反而要在 `onclose` 里小心别误触发重试。

若改成 `fetchEventSource`，形态大致是：

```typescript
await fetchEventSource(`/api/sessions/${sessionId}/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ prompt }),
  signal,
  openWhenHidden: true, // 聊天 UI 常希望后台继续生成
  onmessage(ev) {
    if (ev.event === 'agent') onEvent(JSON.parse(ev.data));
    if (ev.event === 'error') throw new FatalError(JSON.parse(ev.data).message);
  },
  onerror(err) {
    throw err; // 聊天失败不重连，直接失败
  },
});
```

---

## 九、与其它方案选型（面试总结表）

| 场景 | 推荐 |
|------|------|
| 只读通知流、GET、要浏览器自动重连 | `EventSource` |
| POST + Header + 流式 AI、要强控制取消/错误 | `fetch` 手写 或 **`fetchEventSource`** |
| 需要断线续传、`Last-Event-ID` | **`fetchEventSource`** 或手写 |
| 双向、二进制 | WebSocket |
| 不想引依赖、协议简单 | 手写（你现在的做法） |

---

## 十、局限与坑（面试反向提问）

1. **包维护**：微软仓库更新不频繁，生产要评估体积与维护风险。
2. **默认会重试**：`onerror` 若什么都不写，网络闪断会反复 POST（聊天可能 **重复提交 prompt**），长连接场景必须自定义 `onerror` 或 `onopen` throw FatalError。
3. **`onmessage` 收全部 event**：要自己做 `switch (ev.event)`，和原生 EventSource 不同。
4. **headers 类型**：仅 `Record<string, string>`，不能直接用 `Headers` 对象。
5. **用户 abort 时 resolve 不 reject**：调用方要用 `signal.aborted` 或外层状态区分「取消 vs 成功结束」。
6. **与网关**：`onopen` 里常要处理 API Gateway 返回 401/502 但 body 不是 SSE 的情况。
7. **POST 重连**：重连会 **再次发送相同 body**，幂等性要服务端或客户端保证。

---

## 十一、高频面试题 & 参考答案

**1. fetchEventSource 和 EventSource 有什么区别？**  
基于 fetch，支持 POST/Header/signal；回调式 API；可自定义重试；`onmessage` 接收所有事件类型。

**2. 和手写 fetch 读流比，优势是什么？**  
规范级解析（`\r\n`、多行 data）、`Last-Event-ID`、重试、visibility 处理；减少边界 bug。

**3. 为什么 AI 应用常用它？**  
要 POST 大 prompt、带 Authorization、要能 Abort 停止生成，还要消费标准 SSE 帧。

**4. `onerror` 返回数字是什么意思？**  
下次重连前的毫秒数；throw 则终止整个操作。

**5. 用户 abort 后 Promise 是 resolve 还是 reject？**  
**resolve**（库在 `inputSignal` 的 abort 监听里故意不 reject）。

**6. 聊天流该不该开自动重试？**  
通常 **不该**；应在 `onerror` 里 throw，避免重复提交。通知类 SSE 才需要重试。

**7. `openWhenHidden` 干什么用的？**  
默认 false：页面隐藏断开、可见重连；true：后台保持连接（适合持续生成）。

**8. 默认 `onopen` 做什么？**  
检查 `Content-Type` 是否以 `text/event-stream` 开头，否则 throw。

**9. 包是否官方标准？**  
不是 W3C API，是社区/微软实现的 **参考级 polyfill 形态**。

**10. 你们项目适合引入吗？**  
当前手写已满足 POST + 自定义 event + signal；若要加强解析健壮性或要 Last-Event-ID 续传，可引入；若流一次性结束，引入收益有限，还要注意 POST 重试的幂等。

---

## 十二、30 秒口述版

> **`fetchEventSource`** 是 `@microsoft/fetch-event-source` 提供的函数，用 **fetch** 消费 **SSE**，解决原生 **EventSource 只能 GET、不能带 Header** 的问题。它内建 **字节流解析、Last-Event-ID 重连、可配置 onerror 重试、页面可见性管理**，并支持 **POST body 和 AbortSignal**。和手写 fetch 读流相比，它更完整、更贴规范；和 EventSource 相比，它更灵活。面试时要会讲清 **onmessage 接收所有 event 类型**、**用户 abort 时 Promise resolve**、以及 **POST 场景下自动重试的幂等风险**。

你现在的 `Api.ts` 本质上是一个 **精简版 fetchEventSource**；若面试被问到「有没有用过 fetchEventSource」，可以答：「项目用手写 fetch 解析同一 SSE 协议，取舍是不引入依赖、聊天流不需要自动重连，但了解 fetchEventSource 的解析与重试模型。」这样比只背 API 更有说服力。