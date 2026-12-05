1. ## 零、先看表结构（建表是 SQL 的地基）

你的 001_create_orders.sql 建了这样一张表：

```sql
CREATE TABLE IF NOT EXISTS orders (
  id         BIGSERIAL PRIMARY KEY,           -- 自增主键
  user_id    INTEGER  NOT NULL CHECK (user_id > 0),
  amount     NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  status     VARCHAR(20) NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','paid','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**基础概念**：

- `CREATE TABLE IF NOT EXISTS`：建表；`IF NOT EXISTS` 表示表已存在时不报错（幂等，方便重复执行）。
- **数据类型**：`BIGSERIAL`（自增整数）、`INTEGER`、`NUMERIC(12,2)`（定点小数，12 位总长、2 位小数）、`VARCHAR(20)`（变长字符串，最长 20）、`TIMESTAMPTZ`（带时区时间）。
- **约束（Constraint）**：`PRIMARY KEY`（主键，唯一且非空）、`NOT NULL`（非空）、`DEFAULT`（默认值）、`CHECK`（取值校验，数据库层兜底）。
- `CREATE INDEX`：给常用查询条件建索引，避免全表扫描。

> 💡 这里体现一个重要思想：**约束/校验能下放到数据库的就下放**（CHECK、NOT NULL），应用层校验只是第一道，数据库是最后防线。

## 一、插入：`INSERT`

对应 `create` 方法：

```sql
-- pg 里的 $1/$2/$3 是占位符，运行时由参数数组 [input.userId, input.amount, input.status] 替换
INSERT INTO orders (user_id, amount, status)
VALUES ($1, $2, $3)
RETURNING id::text, user_id, amount::float8, status, created_at, updated_at;
```

**语法拆解**：

| 部分                       | 作用                                                       |
| -------------------------- | ---------------------------------------------------------- |
| `INSERT INTO 表名 (列...)` | 指定往哪些列插                                             |
| `VALUES (...)`             | 每行一组值，与列一一对应                                   |
| `RETURNING 列...`          | **PostgreSQL 特有**：插入后直接把该行返回，省一次 `SELECT` |

**知识点**：

- 没列出的列（如 `created_at`、`updated_at`、`id`）用默认值（`DEFAULT` 或自增）。
- `RETURNING *` 返回整行；也可以只返回部分列。你用它拼成"业务对象"，非常实用。

## 二、查询：`SELECT`（SQL 最核心）

你的 `findById`：

```sql
SELECT id::text, user_id, amount::float8, status, created_at, updated_at
FROM orders
WHERE id = $1;
```

### 1. 语法顺序（**这个顺序必须死记，和书写逻辑不一样**）

```sql
SELECT   列           -- ③ 选出哪些列
FROM     表           -- ① 从哪张表
WHERE    条件         -- ② 过滤哪些行
GROUP BY 分组         -- ④（可选）分组
HAVING   分组后过滤   -- ⑤（可选）
ORDER BY 排序         -- ⑥ 结果怎么排
LIMIT    条数         -- ⑦ 取前几条
OFFSET   跳过几条     -- ⑧ 跳过（用于分页）
```

执行时按 **FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT/OFFSET** 的逻辑顺序跑，所以 `WHERE` 里**不能**用 `SELECT` 里起的别名。

### 2. 条件与运算符

```sql
WHERE user_id = $1            -- 等值
WHERE amount > 100            -- 比较：> < >= <= <>
WHERE status IN ('paid','cancelled')  -- 属于集合
WHERE amount BETWEEN 10 AND 100       -- 区间（含边界）
WHERE status LIKE 'pa%'       -- 模糊匹配（% 任意多字符，_ 单个字符）
WHERE created_at >= NOW() - INTERVAL '7 days'  -- 时间：最近一周
WHERE user_id = $1 AND status = 'paid'  -- AND / OR / NOT
```

### 3. 排序：`ORDER BY`

你的 `findPage`：

```sql
FROM orders
WHERE user_id = $1
ORDER BY created_at DESC, id DESC   -- 主排序时间倒序，次排序 id 倒序保证稳定
LIMIT $2 OFFSET $3;
```



**知识点**：

- `DESC` 倒序、`ASC` 升序（默认）。
- **加次级排序**（`id DESC`）：防止同一时刻多条记录排序不稳定，翻页时重复或漏数据——你代码注释里写得很对。
- `LIMIT n OFFSET m`：跳过 m 条取 n 条，就是分页。**注意 OFFSET 从 0 起**，所以代码里换算 `(page-1)*pageSize`。

### 4. 聚合：`count`

你的 `findPage` 里统计总数：

```sql
SELECT count(*)::int AS total
FROM orders
WHERE user_id = $1;
```

- `count(*)` 数行数；`AS total` 给结果列起别名（驱动里就能用 `result.rows[0].total` 拿到）。
- `::int` 是 **PostgreSQL 类型转换语法**，把 `bigint` 转成 `int`。
- 其它聚合：`SUM`、`AVG`、`MIN`、`MAX`；配 `GROUP BY` 按组聚合。

## 三、更新：`UPDATE`

你的 `updateStatus`：

```sql
UPDATE orders
SET status = $2, updated_at = NOW()
WHERE id = $1
RETURNING id::text, user_id, amount::float8, status, created_at, updated_at;
```

**知识点**：

- `SET 列 = 值, 列 = 值`：**整表都会更新**——所以 `WHERE` 千万别漏！忘了 WHERE 会把所有行改掉（这是生产事故高发点）。
- `RETURNING` 同样返回更新后的行；影响 0 行 = `WHERE` 没匹配到 → 你的代码据此返回 `null`。
- `updated_at = NOW()`：手动刷新更新时间（因为 `DEFAULT` 只在插入时生效）。

## 四、删除：`DELETE`

你的 `delete`：

```sql
DELETE FROM orders WHERE id = $1;
```

- 同样是**没有 WHERE 会清空全表**。
- 删除后没有行可返回，所以你用 `result.rowCount === 1` 判断删没删掉（`rowCount` 是驱动返回的受影响行数）。
- 补充：PostgreSQL 也有 `DELETE ... RETURNING`（可以拿回被删的行）；软删除（加 `deleted_at` 字段而不是真删）是生产常用方案。

## 五、三条"用 pg 驱动执行 SQL"的通用注意点

1. **`$1` 占位符 + 参数数组**，永远不要字符串拼接——防注入（你的注释写得很清楚）。
2. **`result.rows`** 是结果行数组，单行查询判空用 `result.rows[0]`。
3. **类型坑**：`NUMERIC` 默认返回字符串（所以 `amount::float8`），`BIGINT` 返回字符串（所以 `id::text`）——你代码已规避。

## 六、进阶：这些语法后面会用到

```sql
-- 联表（JOIN）：查订单时带上用户信息
SELECT o.*, u.name
FROM orders o
JOIN users u ON o.user_id = u.id
WHERE o.user_id = $1;

-- 子查询
SELECT * FROM orders
WHERE user_id IN (SELECT id FROM users WHERE level = 'vip');

-- 事务：多条语句要么全成、要么全败（用 pool.connect() 拿独占连接）
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;  -- 出错时 ROLLBACK

-- GROUP BY：按状态分组统计
SELECT status, count(*), sum(amount)
FROM orders
GROUP BY status;
```

---

**一句话串起来**：`INSERT` 放数据 → `SELECT` 按条件取、排序、分页、聚合 → `UPDATE` 局部改 → `DELETE` 删，配 `RETURNING` 拿回结果、配 `$1` 参数防注入。你这套 Repository 就是这五条语法的完整实战模板。

要不要我在终端里实际建个库，用 `psql` 把每条语法跑一遍给你看真实输出？这样比只看文字直观得多。
