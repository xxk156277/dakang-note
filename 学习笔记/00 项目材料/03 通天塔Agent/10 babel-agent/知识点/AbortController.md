
## 一、一句话定位

**AbortController** 是 Web 平台提供的 **可协作取消（cooperative cancellation）** 机制：由调用方发出「停止」信号，由 `fetch`、流、`setTimeout` 等 **已接入该信号的 API** 在合适时机收尾并拒绝后续工作。

它和 **AbortSignal** 成对出现：

| 角色 | 职责 |
|------|------|
| **AbortController** | 握有控制权，调用 `abort()` 发出取消 |
| **AbortSignal** | 只读信号，传给 `fetch` / 自定义异步逻辑，监听 `abort` 事件 |

设计思想：**一个 Controller 对应一个 Signal，Signal 可传给多处**，实现「一次取消、多处响应」。

---

## 二、核心 API（必背）

### 2.1 AbortController

```javascript
const controller = new AbortController();
const { signal } = controller;

// 发出取消（幂等：多次 abort 只有第一次生效）
controller.abort();                    // reason 默认 DOMException 'AbortError'
controller.abort(new Error('用户点击停止'));  // 自定义 reason（任意类型）

// 只读属性
controller.signal;  // AbortSignal，创建后不变
```

### 2.2 AbortSignal

```javascript
signal.aborted;   // boolean，是否已取消
signal.reason;    // 取消原因；未 abort 时为 undefined

signal.addEventListener('abort', () => { /* 同步触发一次 */ });
signal.onabort = () => { ... };

signal.throwIfAborted();  // 若已 aborted，抛出 reason（常用于循环/生成器内）
```

### 2.3 静态工厂（较新，面试加分）

```javascript
// 一上来就是「已取消」的信号（不触发 abort 事件）
AbortSignal.abort(reason?);

// 超时自动取消
AbortSignal.timeout(5000);  // 超时 reason 多为 TimeoutError DOMException

// 任一子信号 abort，组合信号就 abort（OR 语义）
AbortSignal.any([signalA, signalB]);
```

---

## 三、工作原理（面试要讲清「协作」）

Abort **不是** 像 `kill -9` 那样硬杀线程，而是：

1. 调用 `controller.abort(reason)`
2. `signal.aborted` 变为 `true`，`signal.reason` 被设置
3. 触发 **`abort` 事件**（同步）
4. 各消费方在监听到后 **自行清理**：
   - `fetch`：中止网络、body 读失败
   - `ReadableStream`：`reader.read()`  reject
   - 你自己的 `while` 循环：检查 `signal.aborted` 或 `throwIfAborted()`

因此：**传了 `signal` 但从不检查 = 取消无效**。这是和 EventSource 的 `close()`、旧式 `xhr.abort()` 的本质区别——后者更偏「API 内置中断」，Abort 是 **跨 API 的统一信号协议**。

---

## 四、与 fetch / 流式响应（结合你项目）

你项目里 `streamChat` 已预留 `signal`：

```27:40:apps/web/Api.ts
export async function streamChat(
    sessionId: string,
    prompt: string,
    onEvent: (e: AgentEvent) => void,
    signal?: AbortSignal
): Promise<void> {
    const res = await fetch(`/api/sessions/${sessionId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
        signal,
    });
```

### 4.1 fetch 收到 abort 时

- 请求进行中：`fetch` Promise **reject**
- 错误类型：通常是 **`DOMException`，`name === 'AbortError'`**
- 流已开始读：`reader.read()` 也会 reject（AbortError）
- **不会** 得到 `res.ok === false` 的 HTTP 响应——是客户端主动断连，不是 4xx/5xx

典型 UI 模式：

```javascript
const controller = new AbortController();

try {
  await streamChat(sessionId, prompt, onEvent, controller.signal);
} catch (err) {
  if (err.name === 'AbortError') return; // 用户主动停止，不算失败
  // 其它错误才 toast
}

// 用户点「停止」
controller.abort();
```

### 4.2 流式读取循环里还应检查 signal

你当前循环只靠 `reader.read()` 被 abort 打断；更稳妥可在循环头加：

```javascript
signal?.throwIfAborted();
// 或
if (signal?.aborted) return;
```

否则某些边界（例如长时间卡在解析逻辑、未再调用 `read`）可能延迟响应取消。

### 4.3 与服务端的关系

浏览器 abort → TCP/HTTP 连接断开 → Node `req` 触发 **`'close'`** / **`'aborted'`**。服务端应：

- 清除心跳 `setInterval`
- 停止向 LLM 上游继续请求
- 避免孤儿进程/计费

**注意**：abort 只保证客户端不再等；服务端是否立刻停算力，取决于你是否监听了连接关闭。

---

## 五、常见使用场景（面试列举）

| 场景 | 用法 |
|------|------|
| 搜索框防抖请求 | 新请求前 `prevController.abort()`，再 `new AbortController()` |
| React 组件卸载 | `useEffect` cleanup 里 `controller.abort()` |
| 路由切换 | 把同一 `signal` 传给页面内所有 fetch |
| 超时 | `signal: AbortSignal.timeout(8000)` 或 `AbortSignal.any([userSignal, AbortSignal.timeout(8000)])` |
| 竞态 | 只采纳「最后一次」请求的结果（abort 旧请求） |
| 流式 AI 聊天 | 停止生成按钮 → `abort()` |
| `addEventListener` | 第三个参数 `{ signal }`，组件卸载时自动移除监听 |

---

## 六、React 中的标准模式（高频）

```javascript
useEffect(() => {
  const ac = new AbortController();

  (async () => {
    try {
      const data = await fetch('/api/x', { signal: ac.signal }).then(r => r.json());
      setData(data);
    } catch (e) {
      if (e.name === 'AbortError') return;
      setError(e);
    }
  })();

  return () => ac.abort(); // 卸载 / 依赖变化时取消
}, [id]);
```

**Strict Mode 双 mount**：开发环境 effect 会执行两次，第一次 cleanup 会 abort，属正常；要区分「用户取消」和「Strict Mode 取消」通常看业务是否需要忽略 AbortError。

**不要用 boolean `let cancelled = true`** 替代 AbortController：boolean 无法取消正在进行的 `fetch`，只能防止 `setState`。

---

## 七、自定义异步函数如何支持 signal（手写库/API 必考）

```javascript
async function doWork(signal?: AbortSignal) {
  signal?.throwIfAborted();

  signal?.addEventListener('abort', () => {
    cleanup(); // 关 socket、清定时器
  }, { once: true });

  for (const chunk of chunks) {
    signal?.throwIfAborted();
    await process(chunk);
  }
}
```

或使用 **`AbortSignal` 与 Promise 组合**（无内置 helper 时的经典写法）：

```javascript
function abortable(promise, signal) {
  if (signal?.aborted) return Promise.reject(signal.reason);
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal?.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (v) => { signal?.removeEventListener('abort', onAbort); resolve(v); },
      (e) => { signal?.removeEventListener('abort', onAbort); reject(e); }
    );
  });
}
```

---

## 八、与其它「取消」方式对比

| 方式 | 特点 |
|------|------|
| **AbortController** | 标准、可组合、fetch/streams/DOM 原生支持 |
| **XHR `.abort()`** | 仅 XMLHttpRequest，老项目 |
| **EventSource `.close()`** | 仅关闭 SSE 连接，无统一 reason、不能传给 fetch |
| **boolean 标志位** | 只能防 setState，不能断网络 |
| **Promise 无取消** | 旧痛点，Abort 是官方解法 |
| **RxJS `Subscription.unsubscribe()`** | 库内取消，概念类似但生态独立 |

---

## 九、错误处理细节（易错点）

```javascript
try {
  await fetch(url, { signal });
} catch (err) {
  if (err.name === 'AbortError') { /* 用户/超时/主动取消 */ }
}
```

- **`abort()` 无参**：`reason` 为 `DOMException`，message 常为 `"The user aborted a request."`
- **`AbortSignal.timeout(ms)`**：reason 多为 `TimeoutError`
- **自定义 reason**：`abort(new Error('xxx'))`，catch 里用 `err === reason` 或判断类型
- **幂等**：重复 `abort()` 不会改变已设置的 `reason`（以第一次为准）
- **abort 后** `signal.aborted` 恒为 `true`，不能「恢复」；要新任务必须 **`new AbortController()`**

---

## 十、进阶：组合与竞态

### 10.1 请求竞态（搜索）

```javascript
let current: AbortController | null = null;

async function search(q: string) {
  current?.abort();
  current = new AbortController();
  const { signal } = current;

  const res = await fetch(`/api/search?q=${q}`, { signal });
  return res.json();
}
```

### 10.2 用户取消 + 超时

```javascript
const user = new AbortController();
const signal = AbortSignal.any([
  user.signal,
  AbortSignal.timeout(30_000),
]);
await fetch(url, { signal });
```

### 10.3 与 EventSource 对比（衔接上一讲）

EventSource **没有** `AbortSignal` 参数，只能 `es.close()`。POST 流式聊天用 **fetch + signal** 是选型上的优势之一。

---

## 十一、Node.js 环境

- Node 15+ 提供全局 `AbortController` / `AbortSignal`
- `fetch`（undici）、`http` 部分场景、`stream`、测试工具可接 `signal`
- 老 Node 需 polyfill；库（如 `lru-cache`）会检测是否存在

服务端 **Outgoing** 请求也可传 `signal`，在客户端断开时 abort 上游 LLM 请求。

---

## 十二、高频面试题 & 参考答案

**1. AbortController 和 AbortSignal 区别？**  
Controller 负责 `abort()`；Signal 只读、传给消费者。一对一双向绑定，Signal 可共享给多个 API。

**2. 为什么叫「协作式」取消？**  
标准只保证信号传播；消费者必须监听 `abort` 或检查 `aborted`，否则任务继续跑。

**3. fetch abort 后错误是什么？**  
一般是 `DOMException`，`name === 'AbortError'`，不是 HTTP 状态码。

**4. 多次调用 `abort()` 会怎样？**  
只有第一次有效；`reason` 不变；`abort` 事件只派发一次。

**5. 组件卸载为什么要 abort？**  
避免请求返回后 `setState` 造成内存泄漏和 React 警告；同时释放网络与流。

**6. 和 Promise 取消提案的关系？**  
曾讨论 `cancelable Promise`；Web 最终采用 AbortSignal 作为跨 API 统一方案。

**7. `AbortSignal.timeout` 和 `setTimeout` + abort 区别？**  
语义标准、reason 类型一致、与 `AbortSignal.any` 组合更方便。

**8. 流式 `while (reader.read())` 如何停？**  
`fetch` 的 `signal` abort → `read()` reject；或在循环内 `throwIfAborted()`。

**9. 服务端如何感知？**  
连接关闭；应监听 `req.on('close')` 并停止写流和上游调用。

**10. TypeScript 里 `signal?: AbortSignal` 最佳实践？**  
可选参数；函数入口 `throwIfAborted()`；catch 区分 `AbortError` 与业务错误。

---

## 十三、30 秒口述版

> **AbortController** 提供统一的 **取消信号**：`controller.signal` 传给 `fetch` 等 API，`controller.abort(reason)` 后 `signal.aborted` 为真并触发 `abort` 事件，相关 Promise 以 **AbortError** 拒绝。这是 **协作式** 的，消费者必须接 signal。React 里在 **effect cleanup** 中 abort，可解决卸载后仍 setState 和流式请求停不下来的问题。静态方法 **`AbortSignal.timeout` / `any`** 用于超时与组合。与 EventSource 的 `close`、boolean 标志位相比，它是现代 Web 取消的 **标准答案**。

---

你项目里 API 层已支持 `signal`，若 `App.tsx` 里聊天组件尚未接「停止」按钮，典型写法是：`useRef` 存当前 `AbortController`，发送前 abort 上一次，卸载时 abort 当前——需要的话我可以按你现有 `App.tsx` 结构写一版接入示例。