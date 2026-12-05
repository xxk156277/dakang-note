
Zod 是一个 **TypeScript 优先的 Schema 声明与校验库**。你用它声明一个"数据的形状"（Schema），Zod 会在运行时校验数据是否符合这个形状，同时自动推导出对应的 TypeScript 类型。

> 核心价值：**一份 Schema = 运行时校验 + 编译期类型**，不用再写两份。

## 一、基础用法

### 1. 定义 Schema

```typescript
import { z } from "zod";

const userSchema = z.object({
  name: z.string(),
  age: z.number(),
  email: z.string().email(),
});
```

### 2. 校验数据

```typescript
// 安全解析 —— 成功返回 data，失败返回 error（不会抛异常）
const result = userSchema.safeParse({ name: "张三", age: 20, email: "a@b.com" });
if (result.success) {
  result.data; // 类型是 User（已收窄）
} else {
  result.error; // ZodError，含详细的字段错误
}

// 直接解析 —— 失败会抛异常
const user = userSchema.parse({ ... });

// 异步校验（配合 refine 里的 async）
await userSchema.parseAsync(data);
```

### 3. 推导 TypeScript 类型

```typescript
type User = z.infer<typeof userSchema>;
// 等价于: { name: string; age: number; email: string }
```

> 这是 Zod 最吸引人的特性：**类型从 Schema 自动推导**，Schema 改了类型跟着变，永远同步。

## 二、常用内置校验器

```typescript
// 字符串
z.string()
z.string().min(2, "至少 2 个字符")
z.string().max(10)
z.string().email()
z.string().url()
z.string().regex(/^[a-z]+$/)
z.string().uuid()

// 数字
z.number()
z.number().int()          // 整数
z.number().positive()     // 正数
z.number().nonnegative()  // 非负数
z.number().min(0).max(100)
z.number().multipleOf(5)

// 布尔 / 空值
z.boolean()
z.null()
z.undefined()

// 数组 / 对象 / 枚举
z.array(z.string())                        // string[]
z.enum(["paid", "pending"])                // 限定字面量值
z.object({ ... })
```

## 三、进阶用法

### 1. 组合与嵌套

```typescript
const addressSchema = z.object({ city: z.string() });
const userSchema = z.object({
  name: z.string(),
  address: addressSchema,
  tags: z.array(z.string()),
});
```

### 2. 可选 / 默认 / 可空

```typescript
z.string().optional()   // 可缺省
z.string().nullable()   // 可为 null
z.string().default("默认值")  // 缺省时给默认值
z.string().or(z.number())    // 字符串或数字
```

### 3. 自定义校验 `refine` / `superRefine`

```typescript
const passwordSchema = z
  .string()
  .min(8)
  .refine((val) => /\d/.test(val), "必须包含数字");

// 跨字段校验（比如两次密码一致）
z.object({ password: z.string(), confirm: z.string() })
  .refine((data) => data.password === data.confirm, {
    message: "两次密码不一致",
    path: ["confirm"], // 错误指向 confirm 字段
  });
```

### 4. `transform` 转换数据

```typescript
const schema = z.string().transform((val) => val.toUpperCase());
schema.parse("hello"); // "HELLO"
```

### 5. 提取错误信息

```typescript
const result = userSchema.safeParse(badData);
if (!result.success) {
  // 每个字段的错误
  for (const issue of result.error.issues) {
    console.log(issue.path, issue.message);
  }
}
```

## 四、结合你的代码

你的 `order.ts` 已经用得很标准：

```typescript
export const orderSchema = z.object({
  id: z.string(),
  userId: z.number().int().positive(),          // 正整数
  amount: z.number().nonnegative(),             // 非负数
  status: z.enum(["paid", "pending"]),          // 限定两个状态
});

export const orderPageSchema = z.object({
  items: z.array(orderSchema),                  // 订单数组
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

// 用 z.infer 推导出类型，直接替换之前手写的 interface
export type Order = z.infer<typeof orderSchema>;
export type OrderPage = z.infer<typeof orderPageSchema>;
```

### 在 BFF 里的典型用法（校验上游返回）

你的 `OrderClient.getOrders` 现在用 `as OrderPage` 断言类型，这只是"告诉 TS"，**运行时并不会真正校验**。更安全的做法是用 Zod 在运行时校验：

```typescript
async getOrders(query: OrderQuery): Promise<OrderPage> {
  const url = new URL("/internal/orders", this.baseUrl);
  url.search = new URLSearchParams({ ... }).toString();

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Order Service 返回 ${response.status}`);
  }

  const data = await response.json();
  return orderPageSchema.parse(data); // 运行时校验 + 类型推导，一举两得
}
```

这样上游返回结构变了，会**立刻在运行时暴露**，而不是悄悄出错。

需要我帮你把 `OrderClient` 改成用 `orderPageSchema.parse` 校验吗？