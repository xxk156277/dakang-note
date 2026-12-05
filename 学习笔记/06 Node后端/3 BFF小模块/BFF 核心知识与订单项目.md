# BFF 核心知识与订单项目

## 一句话定义

> BFF（Backend For Frontend）是面向特定前端的服务端应用层，位于前端与领域后端之间，负责数据聚合、协议适配和统一治理，但不承担核心领域事务。

```text
前端
  ↓
BFF：页面数据编排与适配
  ↓
用户、订单、库存等领域服务
```

从不同视角看：

- 对前端：BFF 就是后端接口。
- 对领域服务：BFF 是调用方和编排层。
- 对整个系统：BFF 是服务端中间层。

## BFF 解决什么问题

### 1. 多接口聚合

一个页面需要用户、权限、订单、消息、配置等数据时，前端只请求一次页面级接口，BFF 在服务端并行请求多个上游并组装结果。

```text
前端请求 dashboard
→ BFF 并行请求多个上游
→ 组装 Dashboard 数据
→ 一次返回前端
```

### 2. 多端适配

- Web 返回完整字段。
- Mobile 返回精简字段。
- 小程序适配自己的登录和协议。

多端和 C 端是 BFF 的典型场景，但不是必要条件。复杂 B 端同样适用，例如编辑器初始化时聚合页面 Schema、物料、权限、版本和发布状态。

### 3. 稳定前端契约

上游字段或服务发生变化时，由 BFF 转换成前端稳定依赖的数据结构。

```text
上游 user_name
→ BFF 转为 userName
→ 前端无需跟随上游变化
```

### 4. 统一治理

- 参数校验。
- requestId 与日志。
- 上游超时。
- 错误格式。
- 缓存和降级。
- 鉴权与 Token 转换。
- 隐藏内部服务地址。

## BFF 不应该负责什么

- 支付、扣库存等核心领域规则。
- 核心数据持久化。
- 跨服务强事务。
- 纯组件展示状态。
- 没有任何治理价值的机械透传。

## 与前端 Redux Saga 的关系

Redux Saga 中的多接口调用和数据组装属于“前端侧 BFF-like 编排”，但不能严格称为 BFF，因为它运行在浏览器。

```text
Redux Saga
→ 调用多个接口、控制并发、组装数据
→ 类似 BFF 的 Service 编排层
```

楼层模板的数据处理可以这样理解：

- 保存前转换：ViewModel 转后端 DTO，属于序列化或协议适配。
- 查询后转换：后端 DTO 转 ViewModel，属于反序列化或适配层。
- 最终提供组件渲染：属于前端应用层或 Selector。

适合留在前端的逻辑：

- 展示格式。
- 组件临时状态。
- 表单交互字段。

适合下沉到 BFF 的逻辑：

- 跨服务聚合。
- 多端共用的协议转换。
- 权限和安全边界。
- 统一异常、超时和日志。

## 与 SSR、CSR 和静态降级的关系

三者不是同一个概念：

```text
SSR：服务端生成首屏 HTML
BFF：聚合和转换后端数据
静态降级：服务异常时返回兜底页面
```

典型架构：

```text
浏览器
→ CDN / Nginx
→ SSR 服务
→ BFF
→ 领域后端
```

异常时：

```text
SSR 超时或返回 5xx
→ CDN / Nginx
→ 返回静态兜底页
```

Node 服务也可以同时承担 SSR 和 BFF：它先聚合后端数据，再渲染 HTML。但如果服务只负责 SSR 和静态降级，就更准确地叫 SSR 页面服务或渲染网关。

## BFF 会不会让请求变慢

会。单接口机械透传会增加一次网络跳转：

```text
直接：前端 → 后端

BFF：前端 → BFF → 后端
```

BFF 适用的前提是收益大于额外延迟：

- 聚合多个接口，减少浏览器请求数。
- BFF 在内网并行请求多个服务。
- 命中缓存后不再请求上游。
- 提供鉴权、安全、协议适配和稳定契约。

判断原则：

- 单接口原样透传：通常不需要 BFF。
- 单接口但需要鉴权、缓存或协议适配：可以使用。
- 多接口聚合：很适合。
- 多端返回结构不同：很适合。

## Express 中的关键机制

### `createBffApp` 的执行时机

服务启动时同步完成：

```text
创建 Express 实例
→ 创建 Client
→ 将 Client 注入 Service
→ 创建 Router
→ 按顺序注册中间件
→ 返回 app
```

这里的 `app.use` 只是同步注册处理器，不会立即执行请求逻辑。

请求到达后才执行：

```text
requestLogger 同步建立 requestId
→ next
→ 路由和 Zod 同步处理输入
→ Client 异步 fetch 上游
→ 返回响应
→ finish 事件输出日志
```

### `app.use('/bff', bffRoutes)`

第一个参数是 Router 的挂载路径前缀。

```text
app.use 前缀：/bff
Router 内部路径：/dashboard
最终接口：/bff/dashboard
```

请求进入 Router 后：

```text
originalUrl：/bff/dashboard?page=1
baseUrl：/bff
path：/dashboard
```

## GitHub BFF Demo 的核心机制

学习项目：`paduma/bff-gateway-demo`

核心文件：

- `src/index.ts`：启动 BFF 和 Mock 服务。
- `src/mock-services/index.ts`：模拟多个领域服务。
- `src/gateway/aggregator.ts`：并行聚合、超时、缓存与 fallback。
- `src/routes/bff.ts`：暴露给前端的 BFF 路由。

### `Promise.all` 与局部降级

项目使用的是 `Promise.all`，不是 `Promise.allSettled`。

它仍然能够局部降级，是因为每个 `fetchService` 在内部捕获异常并返回 fallback：

```text
上游失败或超时
→ fetchService catch
→ 返回 fallback 数据
→ Promise 变成 fulfilled
→ Promise.all 正常结束
```

因此最终每块数据都可能标记来源：

```text
live：来自上游
cache：来自缓存
fallback：来自降级默认值
```

与 `Promise.allSettled` 的区别：

- `Promise.all + 内部 catch`：可以直接解构结果，但未捕获异常仍会导致整体失败。
- `Promise.allSettled`：外层一定能看到每个 Promise 的状态，但需要逐项处理 fulfilled 和 rejected。

### 缓存边界

不是所有接口都会自动缓存，只有显式传入 `cacheKey` 和 `cacheTtl` 的调用才缓存。

- Dashboard 中只有 config 缓存 5 分钟。
- `/bff/orders` 缓存 30 秒。
- `/bff/config` 缓存 5 分钟。
- `/bff/proxy/*` 演示接口直接请求上游，不使用缓存。

Demo 使用进程内存缓存：

```text
只在当前 Node 进程有效
→ 服务重启后清空
→ 多实例之间不共享
```

生产多实例如果需要共享缓存，通常使用 Redis；也可以根据业务接受各实例独立缓存。

## BFF 订单小项目：纯文字伪代码

### 模块关系

```text
浏览器或 curl
→ BFF Express 应用
→ requestLogger
→ orderRouter
→ orderQuerySchema
→ OrderQueryService
→ OrderClient
→ Mock Order Service
→ OrderClient 校验上游响应
→ orderRouter 包装响应
→ 浏览器收到结果
→ requestLogger 输出完成日志
```

### 1. Mock Order Service

```text
创建独立 Express 服务，监听 3001
→ 接收 userId、page、pageSize
→ 根据 page 和 pageSize 计算分页起点
→ 生成少量 Mock 订单
→ 正常模式返回分页订单
→ error 模式返回 500
→ delay 模式延迟返回，用于模拟慢上游
```

### 2. OrderClient

```text
接收订单查询参数和 requestId
→ 根据 baseUrl 构造上游 URL
→ 拼接 userId、page、pageSize
→ 透传 requestId
→ 设置 fetch 超时
→ 请求 Mock Order Service
→ 非 2xx 转换为 UpstreamError
→ 超时转换为 UpstreamTimeoutError
→ 使用 Zod 校验上游 JSON
→ 返回 OrderPage
```

OrderClient 是上游 HTTP 适配器，不是 Express 中间件。

### 3. OrderQueryService

```text
接收合法查询参数
→ 调用 OrderClient
→ 返回订单页
```

当前业务简单，所以 Service 只是转发；未来可以在这里并行聚合商品、库存等服务。

### 4. orderQuerySchema

```text
接收 URL 字符串参数
→ 将字符串转换为数字
→ 校验 userId 为正整数
→ page 默认 1
→ pageSize 默认 20，范围 1 到 100
→ 失败时抛出 ZodError
```

### 5. orderRouter

```text
接收 GET /api/orders
→ 用 Zod 校验 query
→ 从请求上下文读取 requestId
→ 调用 OrderQueryService
→ 包装为 requestId + data
→ 返回 JSON
```

Route 只处理 HTTP 输入输出，不直接写上游 fetch。

### 6. requestLogger

```text
请求进入时生成或接收 requestId
→ 记录开始时间
→ 把 requestId 写入响应头和请求上下文
→ next 放行
→ 响应 finish 时记录状态码和耗时
→ 异常时额外记录错误类型和内部消息
```

### 7. errorHandler

```text
ZodError
→ 400 VALIDATION_ERROR

UpstreamError
→ 502 UPSTREAM_ERROR

UpstreamTimeoutError
→ 504 UPSTREAM_TIMEOUT

其他错误
→ 500 INTERNAL_ERROR
```

BFF 不直接把上游错误内容透传给前端。前端只依赖稳定错误契约，详细异常写入服务端日志。

### 8. createBffApp

```text
创建 Express app
→ 用配置创建 OrderClient
→ 把 OrderClient 注入 OrderQueryService
→ 注册 requestLogger
→ 把 orderRouter 挂载到 /api/orders
→ 最后注册 errorHandler
→ 返回 app
```

中间件顺序：

```text
requestLogger → orderRouter → errorHandler
```

## 面试回答模板

> BFF 本质上仍属于服务端，但不承担核心领域事务，而是面向特定前端提供应用编排和协议适配。我实现的订单 BFF 使用 Express 和 Zod，在路由边界校验参数，通过 Service 和 Client 分离业务编排与上游通信，并统一处理 requestId、日志、502 上游错误和 504 超时。对于多个上游，可以使用 Promise.all 并行调用，并在每个调用内部返回 fallback，或者使用 Promise.allSettled 在外层处理部分失败。

## 最终检查清单

- 能解释 BFF 为什么仍属于服务端。
- 能区分 BFF、SSR 和静态页降级。
- 能区分 Redux Saga 编排与真正 BFF。
- 能解释单接口经过 BFF 为什么可能变慢。
- 能解释 Route、Service、Client 的边界。
- 能解释 `Promise.all + 内部 catch` 的降级机制。
- 能解释哪些接口应该缓存，以及进程内缓存的限制。
- 能解释 400、502、504 的区别。

## 相关笔记

- [[C-前端学习/思维导图/前端八股补齐路线|前端八股补齐路线]]
- [[2026.07.15 声网 - 1面|声网一面原文]]
- [[通天塔-简介|通天塔简介]]
