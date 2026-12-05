# Express 订单 BFF 学习模块实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `express-order-bff-learning` 中实现一个可运行、可测试、可手工验收的订单查询 BFF，覆盖真实 HTTP 代理、Zod 参数校验、统一异常和结构化日志。

**Architecture:** 本地运行两个 Express 5 服务：BFF 监听 `3000`，模拟上游订单服务监听 `3001`。BFF 按 `route → schema → OrderQueryService → OrderClient → upstream` 调用，错误统一进入 `errorHandler`，请求由 `requestLogger` 生成并透传 requestId。

**Tech Stack:** Node.js 22+、TypeScript 5、Express 5、Zod 4、Vitest、Supertest、原生 `fetch`/`AbortSignal.timeout`

## Global Constraints

- 新项目固定创建在仓库根目录 `express-order-bff-learning`，不接入低代码项目。
- 只实现订单分页查询，不接数据库、登录、前端、缓存、消息队列或导出。
- BFF 与上游必须是两个独立 HTTP 服务。
- 对外错误只允许 `VALIDATION_ERROR`、`UPSTREAM_ERROR`、`UPSTREAM_TIMEOUT`、`INTERNAL_ERROR`。
- 所有成功和错误响应都必须包含 requestId。
- 每个行为严格执行 RED → GREEN → REFACTOR，并保留 curl 手工验收命令。

---

## 文件结构

```text
express-order-bff-learning/
├── package.json                       # 依赖和启动、测试命令
├── tsconfig.json                      # TypeScript 配置
├── vitest.config.ts                   # Vitest 配置
├── README.md                          # 学习说明和 curl 验收
├── src/
│   ├── shared/order.ts                # 订单、分页结果及上游响应 Schema
│   ├── upstream/create-order-app.ts   # 模拟订单上游 Express app
│   ├── upstream/server.ts             # 上游 3001 启动入口
│   └── bff/
│       ├── create-bff-app.ts          # BFF 依赖组装和中间件顺序
│       ├── server.ts                  # BFF 3000 启动入口
│       ├── order-query-schema.ts      # 对外 query 校验和转换
│       ├── orders-route.ts            # HTTP 输入输出
│       ├── order-query-service.ts     # BFF 业务编排
│       ├── order-client.ts            # 上游 HTTP 通信和超时
│       ├── errors.ts                  # 可识别的应用异常
│       ├── error-handler.ts           # HTTP 错误映射
│       └── request-logger.ts          # requestId 和完成日志
└── tests/
    ├── helpers/start-server.ts        # 测试用随机端口服务器
    ├── upstream/order-app.test.ts
    └── bff/
        ├── orders-happy-path.test.ts
        ├── validation.test.ts
        ├── upstream-failures.test.ts
        └── request-logger.test.ts
```

---

### Task 1: 建立项目并实现模拟订单上游

**Files:**
- Create: `express-order-bff-learning/package.json`
- Create: `express-order-bff-learning/tsconfig.json`
- Create: `express-order-bff-learning/vitest.config.ts`
- Create: `express-order-bff-learning/src/shared/order.ts`
- Create: `express-order-bff-learning/src/upstream/create-order-app.ts`
- Test: `express-order-bff-learning/tests/upstream/order-app.test.ts`
- Test helper: `express-order-bff-learning/tests/helpers/start-server.ts`

**Interfaces:**
- Produces: `createOrderApp(options?: { mode?: "normal" | "error"; delayMs?: number }): Express`
- Produces: `Order`, `OrderPage` 和 `orderPageSchema`
- Produces: `startServer(app): Promise<{ baseUrl: string; close(): Promise<void> }>`

- [ ] **Step 1: 创建工具配置并安装依赖**

`package.json`：

```json
{
  "name": "express-order-bff-learning",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "express": "^5.1.0",
    "zod": "^4.0.0"
  },
  "devDependencies": {
    "@types/express": "^5.0.0",
    "@types/node": "^24.0.0",
    "@types/supertest": "^6.0.0",
    "supertest": "^7.1.0",
    "tsx": "^4.20.0",
    "typescript": "^5.9.0",
    "vitest": "^3.2.0"
  }
}
```

`tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "types": ["node", "vitest/globals"]
  },
  "include": ["src", "tests", "vitest.config.ts"]
}
```

`vitest.config.ts`：

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    clearMocks: true,
  },
});
```

Run: `cd express-order-bff-learning && npm install`

Expected: 依赖安装成功并生成 `package-lock.json`。

- [ ] **Step 2: 写模拟上游的失败测试**

`tests/upstream/order-app.test.ts`：

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createOrderApp } from "../../src/upstream/create-order-app";

describe("GET /internal/orders", () => {
  it("returns one page of orders", async () => {
    const response = await request(createOrderApp()).get(
      "/internal/orders?userId=1&page=2&pageSize=2",
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      items: [
        { id: "order-1-3", userId: 1, amount: 30, status: "paid" },
        { id: "order-1-4", userId: 1, amount: 40, status: "paid" },
      ],
      page: 2,
      pageSize: 2,
      total: 120,
    });
  });
});
```

`tests/helpers/start-server.ts`：

```ts
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import type { Express } from "express";

export async function startServer(app: Express): Promise<{
  baseUrl: string;
  close(): Promise<void>;
}> {
  const server: Server = await new Promise((resolve) => {
    const listeningServer = app.listen(0, () => resolve(listeningServer));
  });
  const address = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    }),
  };
}
```

- [ ] **Step 3: 运行测试并确认 RED**

Run: `npm test -- tests/upstream/order-app.test.ts`

Expected: FAIL，提示找不到 `src/upstream/create-order-app`。

- [ ] **Step 4: 实现最小模拟上游**

`src/shared/order.ts`：

```ts
import { z } from "zod";

export const orderSchema = z.object({
  id: z.string(),
  userId: z.number().int().positive(),
  amount: z.number().nonnegative(),
  status: z.enum(["paid", "pending"]),
});

export const orderPageSchema = z.object({
  items: z.array(orderSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderPage = z.infer<typeof orderPageSchema>;
```

`src/upstream/create-order-app.ts`：

```ts
import express from "express";
import type { Order } from "../shared/order";

export type UpstreamOptions = {
  mode?: "normal" | "error";
  delayMs?: number;
};

export function createOrderApp(options: UpstreamOptions = {}) {
  const app = express();

  app.get("/internal/orders", async (req, res) => {
    if (options.delayMs) {
      await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    }
    if (options.mode === "error") {
      res.status(500).json({ message: "database unavailable" });
      return;
    }

    const userId = Number(req.query.userId);
    const page = Number(req.query.page);
    const pageSize = Number(req.query.pageSize);
    const start = (page - 1) * pageSize;
    const items: Order[] = Array.from({ length: pageSize }, (_, index) => {
      const orderNumber = start + index + 1;
      return {
        id: `order-${userId}-${orderNumber}`,
        userId,
        amount: orderNumber * 10,
        status: "paid",
      };
    });

    res.json({ items, page, pageSize, total: 120 });
  });

  return app;
}
```

- [ ] **Step 5: 运行测试并确认 GREEN**

Run: `npm test -- tests/upstream/order-app.test.ts`

Expected: PASS，1 test passed。

- [ ] **Step 6: 提交 Task 1**

```bash
git add express-order-bff-learning
git commit -m "feat: add mock order upstream"
```

---

### Task 2: 完成 BFF 正常代理链路

**Files:**
- Create: `express-order-bff-learning/src/bff/order-query-schema.ts`
- Create: `express-order-bff-learning/src/bff/order-client.ts`
- Create: `express-order-bff-learning/src/bff/order-query-service.ts`
- Create: `express-order-bff-learning/src/bff/orders-route.ts`
- Create: `express-order-bff-learning/src/bff/create-bff-app.ts`
- Test: `express-order-bff-learning/tests/bff/orders-happy-path.test.ts`

**Interfaces:**
- Consumes: `orderPageSchema` 和 `startServer(app)`
- Produces: `orderQuerySchema`、`OrderQuery`
- Produces: `OrderClient.getOrders(query, requestId): Promise<OrderPage>`
- Produces: `OrderQueryService.getOrders(query, requestId): Promise<OrderPage>`
- Produces: `createBffApp({ orderApiBaseUrl, timeoutMs? }): Express`

- [ ] **Step 1: 写正常代理链路的失败测试**

`tests/bff/orders-happy-path.test.ts`：

```ts
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createBffApp } from "../../src/bff/create-bff-app";
import { createOrderApp } from "../../src/upstream/create-order-app";
import { startServer } from "../helpers/start-server";

describe("GET /api/orders happy path", () => {
  let upstream: Awaited<ReturnType<typeof startServer>>;

  beforeAll(async () => {
    upstream = await startServer(createOrderApp());
  });

  afterAll(async () => {
    await upstream.close();
  });

  it("validates, proxies and wraps the upstream result", async () => {
    const response = await request(
      createBffApp({ orderApiBaseUrl: upstream.baseUrl }),
    ).get("/api/orders?userId=1&page=1&pageSize=2");

    expect(response.status).toBe(200);
    expect(response.body.requestId).toEqual(expect.any(String));
    expect(response.headers["x-request-id"]).toBe(response.body.requestId);
    expect(response.body.data).toEqual({
      items: [
        { id: "order-1-1", userId: 1, amount: 10, status: "paid" },
        { id: "order-1-2", userId: 1, amount: 20, status: "paid" },
      ],
      page: 1,
      pageSize: 2,
      total: 120,
    });
  });
});
```

- [ ] **Step 2: 运行测试并确认 RED**

Run: `npm test -- tests/bff/orders-happy-path.test.ts`

Expected: FAIL，提示找不到 `src/bff/create-bff-app`。

- [ ] **Step 3: 实现 schema、client、service、route 和依赖组装**

`src/bff/order-query-schema.ts`：

```ts
import { z } from "zod";

export const orderQuerySchema = z.object({
  userId: z.coerce.number().int().positive(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type OrderQuery = z.infer<typeof orderQuerySchema>;
```

`src/bff/order-client.ts`：

```ts
import { orderPageSchema, type OrderPage } from "../shared/order";
import type { OrderQuery } from "./order-query-schema";

export class OrderClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
  ) {}

  async getOrders(query: OrderQuery, requestId: string): Promise<OrderPage> {
    const url = new URL("/internal/orders", this.baseUrl);
    url.search = new URLSearchParams({
      userId: String(query.userId),
      page: String(query.page),
      pageSize: String(query.pageSize),
    }).toString();

    const response = await fetch(url, {
      headers: { "x-request-id": requestId },
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const body: unknown = await response.json();
    return orderPageSchema.parse(body);
  }
}
```

`src/bff/order-query-service.ts`：

```ts
import type { OrderPage } from "../shared/order";
import type { OrderClient } from "./order-client";
import type { OrderQuery } from "./order-query-schema";

export class OrderQueryService {
  constructor(private readonly orderClient: OrderClient) {}

  getOrders(query: OrderQuery, requestId: string): Promise<OrderPage> {
    return this.orderClient.getOrders(query, requestId);
  }
}
```

`src/bff/orders-route.ts`：

```ts
import { Router } from "express";
import type { OrderQueryService } from "./order-query-service";
import { orderQuerySchema } from "./order-query-schema";

export function createOrdersRouter(service: OrderQueryService) {
  const router = Router();

  router.get("/", async (req, res) => {
    const query = orderQuerySchema.parse(req.query);
    const requestId = String(res.locals.requestId);
    const data = await service.getOrders(query, requestId);
    res.json({ requestId, data });
  });

  return router;
}
```

`src/bff/create-bff-app.ts`：

```ts
import { randomUUID } from "node:crypto";
import express from "express";
import { OrderClient } from "./order-client";
import { OrderQueryService } from "./order-query-service";
import { createOrdersRouter } from "./orders-route";

export type BffOptions = {
  orderApiBaseUrl: string;
  timeoutMs?: number;
};

export function createBffApp(options: BffOptions) {
  const app = express();
  const client = new OrderClient(options.orderApiBaseUrl, options.timeoutMs ?? 1000);
  const service = new OrderQueryService(client);

  app.use((req, res, next) => {
    const incomingId = req.header("x-request-id")?.trim();
    const requestId = incomingId || randomUUID();
    res.locals.requestId = requestId;
    res.setHeader("x-request-id", requestId);
    next();
  });
  app.use("/api/orders", createOrdersRouter(service));

  return app;
}
```

- [ ] **Step 4: 运行测试并确认 GREEN**

Run: `npm test -- tests/bff/orders-happy-path.test.ts`

Expected: PASS，1 test passed。

- [ ] **Step 5: 运行类型检查并提交 Task 2**

Run: `npm run typecheck`

Expected: exit 0，无 TypeScript 错误。

```bash
git add express-order-bff-learning
git commit -m "feat: proxy order queries through BFF"
```

---

### Task 3: 映射参数校验异常

**Files:**
- Create: `express-order-bff-learning/src/bff/error-handler.ts`
- Modify: `express-order-bff-learning/src/bff/create-bff-app.ts`
- Test: `express-order-bff-learning/tests/bff/validation.test.ts`

**Interfaces:**
- Consumes: Zod 抛出的 `ZodError`
- Produces: `errorHandler: ErrorRequestHandler`
- Produces: `400 { requestId, error: { code: "VALIDATION_ERROR", message, details } }`

- [ ] **Step 1: 写非法参数的失败测试**

`tests/bff/validation.test.ts`：

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createBffApp } from "../../src/bff/create-bff-app";

describe("order query validation", () => {
  it.each([
    "/api/orders?userId=abc",
    "/api/orders?userId=1&pageSize=101",
  ])("returns a stable 400 response for %s", async (url) => {
    const response = await request(
      createBffApp({ orderApiBaseUrl: "http://127.0.0.1:1" }),
    ).get(url);

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      requestId: expect.any(String),
      error: {
        code: "VALIDATION_ERROR",
        message: "请求参数不合法",
        details: expect.any(Array),
      },
    });
  });
});
```

- [ ] **Step 2: 运行测试并确认 RED**

Run: `npm test -- tests/bff/validation.test.ts`

Expected: FAIL，当前响应为 Express 默认 `500`，不是稳定的 `400` JSON。

- [ ] **Step 3: 实现并注册最后一个异常中间件**

`src/bff/error-handler.ts`：

```ts
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const requestId = String(res.locals.requestId);

  if (error instanceof ZodError) {
    res.locals.errorType = "ZodError";
    res.locals.errorMessage = error.message;
    res.status(400).json({
      requestId,
      error: {
        code: "VALIDATION_ERROR",
        message: "请求参数不合法",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  res.locals.errorType = error instanceof Error ? error.name : "UnknownError";
  res.locals.errorMessage = error instanceof Error ? error.message : "Unknown error";
  res.status(500).json({
    requestId,
    error: { code: "INTERNAL_ERROR", message: "服务内部错误" },
  });
};
```

在 `src/bff/create-bff-app.ts` 导入并在路由之后注册：

```ts
import { errorHandler } from "./error-handler";

app.use("/api/orders", createOrdersRouter(service));
app.use(errorHandler);
```

- [ ] **Step 4: 运行校验测试和全部现有测试**

Run: `npm test -- tests/bff/validation.test.ts`

Expected: PASS，2 tests passed。

Run: `npm run test:run`

Expected: PASS，当前全部测试通过。

- [ ] **Step 5: 提交 Task 3**

```bash
git add express-order-bff-learning
git commit -m "feat: validate order query parameters"
```

---

### Task 4: 映射上游错误和超时

**Files:**
- Create: `express-order-bff-learning/src/bff/errors.ts`
- Modify: `express-order-bff-learning/src/bff/order-client.ts`
- Modify: `express-order-bff-learning/src/bff/error-handler.ts`
- Test: `express-order-bff-learning/tests/bff/upstream-failures.test.ts`

**Interfaces:**
- Produces: `UpstreamError` 和 `UpstreamTimeoutError`
- Produces: 上游非 2xx/非法 JSON → `502 UPSTREAM_ERROR`
- Produces: 上游超时 → `504 UPSTREAM_TIMEOUT`

- [ ] **Step 1: 写上游 500 的失败测试**

`tests/bff/upstream-failures.test.ts`：

```ts
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { createBffApp } from "../../src/bff/create-bff-app";
import { createOrderApp } from "../../src/upstream/create-order-app";
import { startServer } from "../helpers/start-server";

describe("upstream failures", () => {
  const servers: Array<Awaited<ReturnType<typeof startServer>>> = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => server.close()));
  });

  it("maps an upstream 500 to 502", async () => {
    const upstream = await startServer(createOrderApp({ mode: "error" }));
    servers.push(upstream);

    const response = await request(
      createBffApp({ orderApiBaseUrl: upstream.baseUrl }),
    ).get("/api/orders?userId=1");

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      requestId: expect.any(String),
      error: { code: "UPSTREAM_ERROR", message: "订单服务暂不可用" },
    });
  });
});
```

- [ ] **Step 2: 运行测试并确认 RED**

Run: `npm test -- tests/bff/upstream-failures.test.ts -t "maps an upstream 500"`

Expected: FAIL，当前错误被映射为 `500 INTERNAL_ERROR`。

- [ ] **Step 3: 实现 502 异常分类**

`src/bff/errors.ts`：

```ts
export class UpstreamError extends Error {
  override name = "UpstreamError";
}

export class UpstreamTimeoutError extends Error {
  override name = "UpstreamTimeoutError";
}
```

将 `src/bff/order-client.ts` 的 `getOrders` 方法替换为：

```ts
async getOrders(query: OrderQuery, requestId: string): Promise<OrderPage> {
  const url = new URL("/internal/orders", this.baseUrl);
  url.search = new URLSearchParams({
    userId: String(query.userId),
    page: String(query.page),
    pageSize: String(query.pageSize),
  }).toString();

  try {
    const response = await fetch(url, {
      headers: { "x-request-id": requestId },
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!response.ok) {
      throw new UpstreamError(`Order API returned ${response.status}`);
    }
    const body: unknown = await response.json();
    const parsed = orderPageSchema.safeParse(body);
    if (!parsed.success) {
      throw new UpstreamError("Order API returned an invalid payload");
    }
    return parsed.data;
  } catch (error) {
    if (error instanceof UpstreamError) throw error;
    throw error;
  }
}
```

并在文件顶部导入：

```ts
import { UpstreamError } from "./errors";
```

在 `src/bff/error-handler.ts` 的 Zod 分支之后加入：

```ts
if (error instanceof UpstreamError) {
  res.locals.errorType = error.name;
  res.locals.errorMessage = error.message;
  res.status(502).json({
    requestId,
    error: { code: "UPSTREAM_ERROR", message: "订单服务暂不可用" },
  });
  return;
}
```

并导入：

```ts
import { UpstreamError } from "./errors";
```

- [ ] **Step 4: 验证 502 GREEN**

Run: `npm test -- tests/bff/upstream-failures.test.ts -t "maps an upstream 500"`

Expected: PASS，1 test passed。

- [ ] **Step 5: 添加超时失败测试**

在同一个 `describe` 内加入：

```ts
it("maps an upstream timeout to 504", async () => {
  const upstream = await startServer(createOrderApp({ delayMs: 100 }));
  servers.push(upstream);

  const response = await request(
    createBffApp({ orderApiBaseUrl: upstream.baseUrl, timeoutMs: 10 }),
  ).get("/api/orders?userId=1");

  expect(response.status).toBe(504);
  expect(response.body).toEqual({
    requestId: expect.any(String),
    error: { code: "UPSTREAM_TIMEOUT", message: "订单服务响应超时" },
  });
});
```

- [ ] **Step 6: 运行测试并确认超时 RED**

Run: `npm test -- tests/bff/upstream-failures.test.ts -t "maps an upstream timeout"`

Expected: FAIL，当前超时被映射为 `500 INTERNAL_ERROR`。

- [ ] **Step 7: 实现 504 异常分类**

将 `src/bff/order-client.ts` 的 `catch` 替换为：

```ts
} catch (error) {
  if (error instanceof UpstreamError) throw error;
  if (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  ) {
    throw new UpstreamTimeoutError("Order API request timed out");
  }
  throw new UpstreamError(
    error instanceof Error ? error.message : "Order API request failed",
  );
}
```

同时更新导入：

```ts
import { UpstreamError, UpstreamTimeoutError } from "./errors";
```

在 `src/bff/error-handler.ts` 的 `UpstreamError` 分支之前加入：

```ts
if (error instanceof UpstreamTimeoutError) {
  res.locals.errorType = error.name;
  res.locals.errorMessage = error.message;
  res.status(504).json({
    requestId,
    error: { code: "UPSTREAM_TIMEOUT", message: "订单服务响应超时" },
  });
  return;
}
```

同时更新导入：

```ts
import { UpstreamError, UpstreamTimeoutError } from "./errors";
```

- [ ] **Step 8: 运行全部测试和类型检查并提交**

Run: `npm run test:run && npm run typecheck`

Expected: 全部测试 PASS，TypeScript exit 0。

```bash
git add express-order-bff-learning
git commit -m "feat: map upstream failures and timeouts"
```

---

### Task 5: 添加 requestId 和结构化完成日志

**Files:**
- Create: `express-order-bff-learning/src/bff/request-logger.ts`
- Modify: `express-order-bff-learning/src/bff/create-bff-app.ts`
- Modify: `express-order-bff-learning/src/bff/error-handler.ts`
- Test: `express-order-bff-learning/tests/bff/request-logger.test.ts`

**Interfaces:**
- Produces: `LogEntry`
- Produces: `createRequestLogger(writeLog?): RequestHandler`
- Modify: `createBffApp({ orderApiBaseUrl, timeoutMs?, writeLog? })`

- [ ] **Step 1: 写成功和失败日志的失败测试**

`tests/bff/request-logger.test.ts`：

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createBffApp } from "../../src/bff/create-bff-app";
import type { LogEntry } from "../../src/bff/request-logger";

describe("request logger", () => {
  it("writes one completion log with the incoming request id", async () => {
    const logs: LogEntry[] = [];
    const app = createBffApp({
      orderApiBaseUrl: "http://127.0.0.1:1",
      writeLog: (entry) => logs.push(entry),
    });

    const response = await request(app)
      .get("/api/orders?userId=bad")
      .set("x-request-id", "web-request-123");

    expect(response.status).toBe(400);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toMatchObject({
      requestId: "web-request-123",
      method: "GET",
      path: "/api/orders?userId=bad",
      status: 400,
      errorType: "ZodError",
    });
    expect(logs[0].durationMs).toBeGreaterThanOrEqual(0);
  });
});
```

- [ ] **Step 2: 运行测试并确认 RED**

Run: `npm test -- tests/bff/request-logger.test.ts`

Expected: FAIL，提示找不到 `request-logger` 或 `writeLog` 不是合法配置。

- [ ] **Step 3: 实现 logger 并替换临时 requestId 中间件**

`src/bff/request-logger.ts`：

```ts
import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

export type LogEntry = {
  requestId: string;
  method: string;
  path: string;
  status: number;
  durationMs: number;
  errorType?: string;
  errorMessage?: string;
};

export type WriteLog = (entry: LogEntry) => void;

export function createRequestLogger(
  writeLog: WriteLog = (entry) => console.log(JSON.stringify(entry)),
): RequestHandler {
  return (req, res, next) => {
    const startedAt = performance.now();
    const incomingId = req.header("x-request-id")?.trim();
    const requestId = incomingId || randomUUID();

    res.locals.requestId = requestId;
    res.setHeader("x-request-id", requestId);
    res.on("finish", () => {
      writeLog({
        requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(performance.now() - startedAt),
        ...(res.locals.errorType
          ? {
              errorType: String(res.locals.errorType),
              errorMessage: String(res.locals.errorMessage),
            }
          : {}),
      });
    });
    next();
  };
}
```

更新 `src/bff/create-bff-app.ts`：

```ts
import express from "express";
import { errorHandler } from "./error-handler";
import { OrderClient } from "./order-client";
import { OrderQueryService } from "./order-query-service";
import { createOrdersRouter } from "./orders-route";
import { createRequestLogger, type WriteLog } from "./request-logger";

export type BffOptions = {
  orderApiBaseUrl: string;
  timeoutMs?: number;
  writeLog?: WriteLog;
};

export function createBffApp(options: BffOptions) {
  const app = express();
  const client = new OrderClient(options.orderApiBaseUrl, options.timeoutMs ?? 1000);
  const service = new OrderQueryService(client);

  app.use(createRequestLogger(options.writeLog));
  app.use("/api/orders", createOrdersRouter(service));
  app.use(errorHandler);

  return app;
}
```

- [ ] **Step 4: 运行日志测试和全部回归测试**

Run: `npm test -- tests/bff/request-logger.test.ts`

Expected: PASS，1 test passed。

Run: `npm run test:run && npm run typecheck`

Expected: 全部测试 PASS，TypeScript exit 0。

- [ ] **Step 5: 提交 Task 5**

```bash
git add express-order-bff-learning
git commit -m "feat: add structured BFF request logs"
```

---

### Task 6: 添加真实启动入口和手工验收说明

**Files:**
- Create: `express-order-bff-learning/src/upstream/server.ts`
- Create: `express-order-bff-learning/src/bff/server.ts`
- Modify: `express-order-bff-learning/package.json`
- Create: `express-order-bff-learning/README.md`

**Interfaces:**
- Produces: `npm run dev:upstream`，默认监听 `3001`
- Produces: `npm run dev:bff`，默认监听 `3000`
- Consumes: `UPSTREAM_MODE`、`UPSTREAM_DELAY_MS`、`ORDER_API_BASE_URL`、`ORDER_API_TIMEOUT_MS`

- [ ] **Step 1: 添加两个服务启动入口**

`src/upstream/server.ts`：

```ts
import { createOrderApp } from "./create-order-app";

const port = Number(process.env.UPSTREAM_PORT ?? 3001);
const mode = process.env.UPSTREAM_MODE === "error" ? "error" : "normal";
const delayMs = Number(process.env.UPSTREAM_DELAY_MS ?? 0);

createOrderApp({ mode, delayMs }).listen(port, () => {
  console.log(JSON.stringify({ service: "order-service", port, mode, delayMs }));
});
```

`src/bff/server.ts`：

```ts
import { createBffApp } from "./create-bff-app";

const port = Number(process.env.BFF_PORT ?? 3000);
const orderApiBaseUrl = process.env.ORDER_API_BASE_URL ?? "http://127.0.0.1:3001";
const timeoutMs = Number(process.env.ORDER_API_TIMEOUT_MS ?? 1000);

createBffApp({ orderApiBaseUrl, timeoutMs }).listen(port, () => {
  console.log(JSON.stringify({ service: "order-bff", port, orderApiBaseUrl, timeoutMs }));
});
```

- [ ] **Step 2: 在 package.json 中加入开发命令**

将 `scripts` 更新为：

```json
{
  "dev:bff": "tsx watch src/bff/server.ts",
  "dev:upstream": "tsx watch src/upstream/server.ts",
  "test": "vitest",
  "test:run": "vitest run",
  "typecheck": "tsc --noEmit"
}
```

- [ ] **Step 3: 编写 README 学习与手工验收说明**

`README.md` 必须完整写入以下内容：

```markdown
# Express Order BFF Learning

## 请求链

`requestLogger → ordersRoute → Zod → OrderQueryService → OrderClient → Order Service → response`

## 启动

终端 1：`npm run dev:upstream`

终端 2：`npm run dev:bff`

## 手工验收

正常请求：

`curl -i "http://127.0.0.1:3000/api/orders?userId=1&page=1&pageSize=2"`

参数错误：

`curl -i "http://127.0.0.1:3000/api/orders?userId=bad"`

上游错误：停止终端 1，再运行

`UPSTREAM_MODE=error npm run dev:upstream`

随后重复正常请求，应得到 `502 UPSTREAM_ERROR`。

上游超时：停止终端 1，再运行

`UPSTREAM_DELAY_MS=1500 npm run dev:upstream`

随后重复正常请求，应得到 `504 UPSTREAM_TIMEOUT`。

## 状态码

- 400：前端参数不合法
- 502：上游响应失败或格式不合法
- 504：上游超过 BFF 超时时间
- 500：BFF 未识别异常
```

- [ ] **Step 4: 执行完整自动验证**

Run: `npm run test:run && npm run typecheck`

Expected: 所有测试 PASS，TypeScript exit 0。

- [ ] **Step 5: 启动两个服务并执行正常 curl 验收**

Run in terminal 1: `npm run dev:upstream`

Run in terminal 2: `npm run dev:bff`

Run in terminal 3: `curl -i "http://127.0.0.1:3000/api/orders?userId=1&page=1&pageSize=2"`

Expected: HTTP `200`；响应头和响应体含相同 requestId；`data.items` 有 2 条订单；BFF 终端输出单行 JSON 完成日志。

- [ ] **Step 6: 提交 Task 6**

```bash
git add express-order-bff-learning
git commit -m "docs: add BFF runbook and manual checks"
```

---

## 最终学习验收

- [ ] 不看代码画出完整请求链。
- [ ] 解释 `route`、`service`、`client` 的边界。
- [ ] 解释为什么上游 `500` 要转换为 BFF 的 `502`。
- [ ] 使用同一个 requestId 找到一次失败请求。
- [ ] 独立给 `orderQuerySchema` 增加一个可选 `status` 参数及测试。
