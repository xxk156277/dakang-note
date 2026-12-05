# Express 订单 BFF 学习模块设计

## 1. 目标

实现一个独立、可运行、可讲清楚的 TypeScript + Express BFF 小模块，完整覆盖：

- 接口代理
- Zod 参数校验
- 统一异常处理
- 结构化请求日志

业务选择“订单查询”，为后续学习百万数据分页渲染和导出保留自然的扩展方向。本阶段只完成最小请求闭环。

## 2. 范围

项目目录：`express-order-bff-learning`

本阶段包含：

- `bff-service`，监听 `3000` 端口
- `order-service`，监听 `3001` 端口，作为本地模拟上游
- 一个分页订单查询接口
- 正常、参数错误、上游错误、上游超时四类行为
- Vitest + Supertest 自动测试
- curl 手工验收命令

本阶段不包含：

- 数据库和 ORM
- 登录、鉴权和权限控制
- 前端页面
- 百万数据生成、虚拟列表和导出
- 缓存、消息队列和微服务治理

## 3. 架构与请求链

```text
客户端
  │ GET /api/orders?userId=1&page=1&pageSize=20
  ▼
BFF :3000
  ├─ 生成或透传 requestId
  ├─ 记录请求日志
  ├─ Zod 校验并转换 query 参数
  ├─ OrderService 编排查询
  ├─ OrderClient 发起 HTTP 请求并控制超时
  └─ 转换响应或交给统一异常中间件
  │
  ▼
Order Service :3001
  └─ 返回本地模拟的分页订单或故障
```

BFF 和模拟上游必须是两个独立 HTTP 服务，保证“接口代理、网络超时、上游失败”都是真实发生在 HTTP 边界上的行为。

## 4. 接口契约

### 4.1 BFF 接口

```http
GET /api/orders?userId=1&page=1&pageSize=20
```

参数规则：

- `userId`：必填，正整数
- `page`：可选，正整数，默认 `1`
- `pageSize`：可选，取值 `1-100`，默认 `20`

成功响应：

```json
{
  "requestId": "req_xxx",
  "data": {
    "items": [],
    "page": 1,
    "pageSize": 20,
    "total": 100
  }
}
```

错误响应：

```json
{
  "requestId": "req_xxx",
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求参数不合法",
    "details": []
  }
}
```

### 4.2 模拟上游接口

```http
GET /internal/orders?userId=1&page=1&pageSize=20
```

模拟上游负责生成少量稳定订单数据，并提供仅用于测试和手工验收的故障开关：上游报错和延迟。故障开关不属于对外 BFF 业务契约。

## 5. 模块边界

- `route`：定义 URL，将请求交给下一层
- `schema`：校验并把字符串 query 转换为业务类型
- `service`：编排订单查询，不处理 Express 对象
- `order-client`：封装上游地址、HTTP 调用、超时和响应解析
- `request-logger`：生成 requestId，记录方法、路径、状态码和耗时
- `error-handler`：把内部异常映射为稳定 HTTP 错误契约
- `order-service`：提供分页模拟数据和可控故障

关键依赖方向：

```text
route → schema → service → order-client → order-service
  └───────────────────────────────→ error-handler
```

## 6. 异常策略

| 场景 | HTTP 状态码 | 错误码 |
| --- | ---: | --- |
| 参数校验失败 | 400 | `VALIDATION_ERROR` |
| 上游返回 4xx/5xx 或响应不可解析 | 502 | `UPSTREAM_ERROR` |
| 上游超过 BFF 超时时间 | 504 | `UPSTREAM_TIMEOUT` |
| 未识别异常 | 500 | `INTERNAL_ERROR` |

BFF 不直接透传上游错误内容，避免前端依赖不稳定的上游格式，也避免泄露内部信息。服务端日志保留异常类型、消息和 requestId，客户端只接收稳定、有限的错误字段。

## 7. 日志策略

每个请求输出一条单行 JSON 完成日志：

```json
{
  "requestId": "req_xxx",
  "method": "GET",
  "path": "/api/orders",
  "status": 200,
  "durationMs": 12
}
```

异常日志额外记录内部错误类型和消息，但不记录敏感参数。BFF 调用上游时透传 requestId，便于跨服务定位同一次请求。

## 8. 测试与手工验收

采用测试先行，每次只实现一个行为：

1. 合法参数返回分页订单
2. 非法 `userId` 或 `pageSize` 返回 `400`
3. 模拟上游报错时 BFF 返回 `502`
4. 模拟上游延迟时 BFF 返回 `504`
5. 每类响应都带有 requestId

自动测试以 BFF HTTP 契约为主，必要时单独验证 schema 和 order-client。README 提供启动两个服务及上述四类 curl 验收命令。

## 9. 学习验收标准

完成后，学习者应能：

- 画出 `route → schema → service → client → upstream → response` 调用链
- 解释 BFF 聚合、适配和稳定契约的作用
- 解释为什么参数转换在边界完成
- 解释 `502` 与 `504` 的区别
- 使用 requestId 串联请求与错误日志
- 独立增加一个查询参数及对应测试

## 10. 后续扩展顺序

本模块验收后再依次扩展：

1. 游标分页和前端虚拟列表，解决百万数据展示问题
2. Node.js 流式 CSV 导出，避免把全部数据加载到内存
3. 异步导出任务、进度查询和文件下载，处理超大数据集

以上扩展不进入本阶段实现。
