
## 一、`pg` 的两个核心对象：`Client` 与 `Pool`

### 是什么

| | `Client` | `Pool` |
|---|---|---|
| 是什么 | 一条独立的数据库连接 | 一组连接的"池"，按需创建、复用、控制上限 |
| 使用场景 | 事务、脚本、一次性连接 | 绝大多数 Web 服务（每个请求都可能查库） |
| 是否推荐用于服务 | ❌ 每请求新建连接开销大 | ✅ 高并发下不会打满数据库连接数 |
### 为什么
**建立数据库连接开销大（握手 + 认证 + 可能有 SSL），池化后连接可复用**

## 二、`Pool` 的工作机制

```typescript
const pool = new Pool({
  connectionString: "postgresql://user:pass@host:5432/db",
  max: 10,                 // 池内最大连接数，默认 10
  idleTimeoutMillis: 30_000, // 空闲连接超过该时长被关闭，默认 10000
  connectionTimeoutMillis: 2_000, // 等不到空闲连接时的超时，默认 0（不超时）
});
```

几个关键行为：

- **懒创建**：初始化时不会真的连数据库，第一个 `query` 才建立连接。所以你 server.ts 里启动时手动 `await pool.query("SELECT 1")` 做探测（fail fast）是很常见的做法。
- **请求队列**：当所有连接都被占用且有新查询进来时，查询会排队等待；超过 `connectionTimeoutMillis` 会报 `timeout exceeded`。
- **自动回收**：连接空闲超过 `idleTimeoutMillis` 会被关闭。
- **防泄漏**：如果某连接被异常状态破坏（比如网络断了），池会自动把它踢掉并新建。

## 三、`Pool` 的查询 API

### 1. 参数化查询（你代码里的核心用法）

```typescript
// $1/$2 是占位符，第二个参数传数组
const result = await pool.query<OrderRow>(
  `INSERT INTO orders (user_id, amount, status)
   VALUES ($1, $2, $3)
   RETURNING ${returningColumns}`,
  [input.userId, input.amount, input.status],
);
```

**为什么必须用参数化而不是字符串拼接**：你注释里写了，拼接会导致 SQL 注入。参数化查询由驱动负责转义和类型序列化（比如把 JS `number`/`Date` 转成 Postgres 对应的类型）。

### 2. 泛型返回类型

```typescript
const result = await pool.query<OrderRow>(`SELECT ...`);
// result.rows 的类型就是 OrderRow[]
```

`query<T>` 的泛型 `T` 只影响 TypeScript 类型（`rows` 被标注为 `T[]`），运行时不会做任何转换——所以 Row 类型必须和数据库真实列结构对齐，这正是你定义 `OrderRow` 的原因。

### 3. 返回结果结构

```typescript
result.rows      // 行数组
result.rowCount  // 受影响行数（INSERT/UPDATE/DELETE 时有用）
result.fields    // 列元信息
```

你代码里 `result.rows[0] ? toOrder(result.rows[0]) : null` 就是标准判断"查没查到"的模式。

## 四、事务：`pool.connect()` 拿"专属连接"

`pool.query()` 每条都是独立连接、独立事务，无法保证多条语句原子性。需要事务时必须显式拿一条连接：

```typescript
const client = await pool.connect(); // 从池中取出一条独占连接
try {
  await client.query("BEGIN");
  await client.query(`UPDATE orders SET status = $1 WHERE id = $2`, [status, id]);
  await client.query("COMMIT");
} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  client.release(); // ★ 必须归还，否则连接泄漏，池被慢慢耗光
}
```

**关键**：事务的 `BEGIN/COMMIT` 和里面的 SQL 必须用同一个 `client`，且结束必须 `release()` 归还池。你的 `OrderRepository` 目前是单条语句，不需要事务；如果以后有"扣库存 + 建订单"这类多步原子操作，就要用这个模式。

## 五、连接生命周期与优雅关闭

- `pool.end()`：关闭池里所有连接，应用退出前调用，否则进程可能挂住（连接没关、句柄没释放）。
- 生产环境常用：
  ```typescript
  const shutdown = async () => { await pool.end(); process.exit(0); };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
  ```
- 监听连接级错误（比如数据库重启后旧连接失效）：
  ```typescript
  pool.on("error", (err) => console.error("池中空闲连接出错", err));
  ```

## 六、TypeScript 里两种 import 的区别

你项目里 `db.ts` 用值导入（因为要用 `new Pool()`），而 orderRepository.ts / createOrderServiceApp.ts 只用 `import type { Pool }`（因为只拿它当类型标注）：

```typescript
// 需要 new 或调用，用值导入
import { Pool } from "pg";

// 只当类型用（构造函数参数、变量类型注解），用 type 导入，编译后被完全擦除、不会打进产物
import type { Pool } from "pg";
```

这是 `verbatimModuleSyntax` / `isolatedModules` 开启后的规范做法，类型导入更干净、产物更小。

## 七、几个容易踩的坑（你的代码其实已规避）

1. **`NUMERIC` 列默认返回字符串**：为避免精度丢失，`pg` 对 `numeric`/`decimal` 默认给 string。你 `amount::float8` 显式 cast 就是干这个——保证接口输出 JSON 数字。
2. **`BIGINT` 返回字符串**：JS 的 `number` 装不下 64 位整数，驱动默认转 string。你 `id::text` 显式声明，避免客户端以为拿到了 number 类型。
3. **`Date` 序列化不稳定**：你 `toISOString()` 主动固定格式，避免 `Date` 直接 JSON 序列化时输出依赖运行时。
4. **忘了 `client.release()` / `pool.end()`**：事务、关闭时最容易泄漏连接，最终把池打满、数据库拒绝连接。

---

一句话总结你的架构：`db.ts` 只负责**怎么连**（从 `DATABASE_URL` 建池），`OrderRepository` 只负责**怎么查**（参数化 SQL + 行到业务对象映射），server.ts 负责**何时连、何时断**（启动探测 + 生命周期）。这个分层很干净。

需要的话，我可以帮你补一个"事务 + 优雅关闭"的完整示例，或者讲 `Client` 与 `Pool` 在事务场景下更细的区别。