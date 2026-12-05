**AsyncLocalStorage（ALS）** 是 Node.js 提供的一个 API，用来**在异步调用链中隐式地传递上下文数据**，比如"当前是哪个请求""当前用户是谁"，而不需要一层层手动传参。

## 一、它解决什么痛点？

### 一个前端工程师会遇到的真实场景

你在写 BFF 时，想给每条日志都自动带上 `requestId`，方便排查问题。但 Node.js 是异步的：

```javascript
// 没有 ALS 时，你只能这样手动传参 👎
async function handleRequest(req, res) {
  const requestId = generateId()
  await fetchUser(requestId, req.userId)      // 传一次
  await fetchOrders(requestId, req.userId)    // 又传一次
  log(requestId, 'done')                      // 再传一次
}
```

问题很明显：

1. **函数签名污染**：每个函数都要加 `requestId` 参数，层层往下传
2. **容易漏传**：漏了某个中间函数，日志就丢失了上下文
3. **全局变量不可行**：Node 是单线程，但**多个请求并发交错执行**，用全局变量存 `requestId` 会串掉（请求 A 的日志打上了请求 B 的 ID）

### ALS 的解法

```javascript
import { AsyncLocalStorage } from 'node:async_hooks'

const als = new AsyncLocalStorage()

async function handleRequest(req, res) {
  const requestId = generateId()
  // 把 requestId 存进"当前异步上下文"
  als.run({ requestId }, async () => {
    await fetchUser(req.userId)   // 里面可以直接取到 requestId，不用传参
    await fetchOrders(req.userId)
    log('done')
  })
}

async function fetchUser(userId) {
  const { requestId } = als.getStore()  // 自动拿到，不管嵌套多深
  console.log(`[${requestId}] fetching user ${userId}`)
}
```

**核心价值：上下文数据跟着异步调用链自动流动，不用手动传参，也不会串请求。**

## 二、核心概念：它像什么？

作为前端工程师，你可以这样类比：

| 你熟悉的概念            | AsyncLocalStorage 类比                                 |
| ----------------- | ---------------------------------------------------- |
| **React Context** | 在"组件树"中共享数据，不用层层 props —— ALS 在"异步调用链"中共享数据，不用层层传参   |
| **动态作用域**         | JS 是词法作用域（写在哪决定），ALS 提供了类似"动态作用域"的能力（谁调用决定）          |
| **线程局部存储（TLS）**   | 后端语言里"每个线程独立的变量"，但 Node 是单线程+异步，所以需要 ALS 这种"异步上下文"版本 |

> 一句话：**ALS = 异步版的 React Context**，让你在异步链路的任何位置都能拿到"当前请求"的信息。


## 三、原理

Node.js 的 `async_hooks` 模块能追踪每个异步资源的创建和销毁。ALS 基于它，**在每次 `als.run()` 时创建一个新的存储快照，并让这个快照跟随当前异步操作的所有后续回调**，直到异步操作结束。

关键点：

- **`als.run(store, callback)`**：开启一个上下文，`store` 是你要存的数据
- **`als.getStore()`**：在当前上下文里取数据
- **隔离性**：每个 `run()` 有独立的 store，并发请求互不干扰
- **自动传播**：`run()` 里的 `await`、`setTimeout`、`Promise` 等异步操作，都能拿到同一个 store

## 四、实际应用场景

| 场景              | 说明                                    |
| --------------- | ------------------------------------- |
| **日志追踪**        | 自动给每条日志带上 `requestId`、`userId`，排查问题必备 |
| **请求上下文**       | 存用户信息、权限、语言偏好，业务代码随处可取                |
| **数据库事务**       | 一个请求内的多次 DB 操作共享同一个事务/连接              |
| **性能监控**        | 记录请求耗时、调用链路，生成 trace                  |
| **链路追踪（Trace）** | 配合 OpenTelemetry，自动关联分布式调用链           |

### 在框架中的应用

很多 Node 框架内部就用 ALS 实现请求上下文：

- **NestJS**：`@nestjs/cls` 包，封装 ALS 做请求上下文
- **Fastify**：`fastify-request-context`
- **Koa/Express**：常用 ALS 实现 requestId 中间件
- **Next.js**：`headers()` 等 API 的底层就依赖了类似的异步上下文机制

## 五、注意事项

| 注意点              | 说明                                       |
| ---------------- | ---------------------------------------- |
| **有性能开销**        | 每次异步操作都要创建/销毁上下文，高并发场景需 benchmark（通常可接受） |
| **版本要求**         | Node 13.10+ 引入，16.4+ 稳定                  |
| **不要滥用**         | 只存"请求级"的小数据，别存大对象；别用它代替正常传参              |
| **跨 worker 不共享** | 每个 worker 线程独立，天然隔离                      |

## 一句话总结

**AsyncLocalStorage 让你在 Node.js 异步调用链中，像用 React Context 一样共享"当前请求"的上下文数据，是 BFF/后端做日志追踪、请求上下文传递的核心工具。**
