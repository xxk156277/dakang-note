# TypeScript 面试教程

> 面试里考 TS，重点通常不是“背语法”，而是看你能不能用类型系统表达约束、减少运行时错误，并理解类型推导的边界。

## 1. 基础类型

TS 在 JS 类型之上增加了静态检查。常见基础类型包括 `string`、`number`、`boolean`、`null`、`undefined`、`symbol`、`bigint`、数组、元组、字面量类型、`any`、`unknown`、`void`、`never` 等。

```ts
let name: string = "Tom";
let ids: number[] = [1, 2, 3];
let point: [number, number] = [10, 20];

type Method = "GET" | "POST";
const method: Method = "GET";

function fail(message: string): never {
  throw new Error(message);
}
```

> Q1：`any` 和 `unknown` 有什么区别？

`any` 会关闭类型检查，任何操作都允许；`unknown` 表示“类型未知”，使用前必须先缩小类型。面试中可以说：`unknown` 是更安全的 `any`。

```ts
let a: any = 1;
a.toUpperCase(); // 编译不报错，运行可能炸

let b: unknown = 1;
// b.toUpperCase(); // 报错
if (typeof b === "string") {
  b.toUpperCase();
}
```

> Q2：`void`、`undefined`、`never` 怎么区分？

`void` 常用于函数“不关心返回值”；`undefined` 是一个具体值；`never` 表示永远不会正常返回，比如抛错或死循环。

```ts
function log(): void {
  console.log("hi");
}

function crash(): never {
  throw new Error("crash");
}
```

易错点：不要滥用 `any`，它会让 TS 退化成 JS。

## 2. `interface` 与 `type`

`interface` 常用于描述对象结构，适合类实现和声明合并；`type` 能表达更广的类型，比如联合类型、交叉类型、条件类型、映射类型等。

```ts
interface User {
  id: number;
  name: string;
}

type UserId = string | number;
type Admin = User & { role: "admin" };
```

> Q1：`interface` 和 `type` 怎么选？

描述对象模型、需要被 `class implements` 或可能声明合并时，用 `interface` 很自然；需要联合类型、交叉类型、工具类型组合时，用 `type` 更灵活。项目里更重要的是风格统一。

> Q2：`extends` 和交叉类型 `&` 有什么差异？

`interface extends` 更像继承对象结构，属性冲突时通常会直接报错；交叉类型是类型合并，冲突属性可能被合成 `never`。

```ts
type A = { id: string };
type B = { id: number };
type C = A & B; // id: never
```

易错点：`type A = B & C` 不等于运行时对象合并，它只发生在类型层。

## 3. 泛型

泛型用于把“类型”参数化，让函数、接口、类型别名在保持类型安全的同时复用逻辑。

```ts
function first<T>(list: T[]): T | undefined {
  return list[0];
}

const n = first([1, 2, 3]); // number | undefined
const s = first(["a", "b"]); // string | undefined
```

可以用 `extends` 约束泛型范围：

```ts
function getId<T extends { id: string | number }>(item: T) {
  return item.id;
}
```

> Q1：泛型和 `any` 的区别是什么？

`any` 是放弃类型检查；泛型是保留输入和输出之间的类型关系。比如 `first<number>` 返回值就和数组元素类型绑定。

> Q2：泛型约束有什么用？

泛型约束能告诉 TS：“这个类型虽然未知，但至少有某些能力”。例如 `T extends { id: string }` 后，函数内部就能安全访问 `id`。

易错点：泛型不是越多越好；如果类型关系不需要复用，用明确类型更清楚。

## 4. 联合类型与交叉类型

联合类型 `|` 表示“可能是其中一种”；交叉类型 `&` 表示“同时满足多个类型”。

```ts
type Success = { status: "success"; data: string[] };
type ErrorResult = { status: "error"; message: string };
type Result = Success | ErrorResult;

function render(result: Result) {
  if (result.status === "success") {
    return result.data.join(",");
  }
  return result.message;
}
```

> Q1：为什么联合类型不能直接访问所有属性？

因为联合类型只保证公共属性存在。上面的 `Result` 只有 `status` 一定存在，`data` 和 `message` 必须先通过类型缩小确认。

> Q2：交叉类型适合什么场景？

适合组合能力，比如基础用户信息叠加权限、埋点字段、分页参数等。

```ts
type WithTrace = { traceId: string };
type PageQuery = { page: number; pageSize: number };
type TracedPageQuery = PageQuery & WithTrace;
```

易错点：联合类型是“或”，不是对象字段自动可选。

## 5. 类型守卫

类型守卫用于在代码分支中缩小类型。常见方式有 `typeof`、`instanceof`、`in`、字面量判别字段、自定义谓词。

```ts
type Fish = { swim: () => void };
type Bird = { fly: () => void };

function isFish(animal: Fish | Bird): animal is Fish {
  return "swim" in animal;
}

function move(animal: Fish | Bird) {
  if (isFish(animal)) {
    animal.swim();
  } else {
    animal.fly();
  }
}
```

> Q1：`value is Type` 是什么？

它是自定义类型守卫的返回类型，告诉 TS：当函数返回 `true` 时，参数可以被视为某个具体类型。

> Q2：`typeof`、`instanceof`、`in` 分别适合什么？

`typeof` 适合判断基础类型；`instanceof` 适合判断类实例；`in` 适合判断对象是否有某个属性，常用于联合类型。

易错点：类型守卫只影响编译期推导，运行时逻辑仍要写对。

## 6. `keyof` 与 `typeof`

`keyof` 可以拿到对象类型的 key 联合；类型上下文里的 `typeof` 可以从已有变量反推出类型。

```ts
const routes = {
  home: "/",
  user: "/user",
} as const;

type RouteName = keyof typeof routes; // "home" | "user"

function go(name: RouteName) {
  return routes[name];
}
```

> Q1：`keyof` 常用于什么场景？

常用于限制参数只能是对象已有 key，从而避免字符串写错。

```ts
function getValue<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}
```

> Q2：类型里的 `typeof` 和 JS 运行时的 `typeof` 一样吗？

不完全一样。JS 的 `typeof value` 在运行时返回字符串；TS 类型上下文里的 `typeof value` 用来获取变量的静态类型。

易错点：`keyof typeof obj` 是很常见的组合，尤其适合枚举配置对象。

## 7. 条件类型与 `infer`

条件类型形如 `T extends U ? X : Y`，用于根据类型关系选择不同结果。`infer` 可以在条件类型里声明一个待推断的类型变量。

```ts
type MyReturnType<T> = T extends (...args: any[]) => infer R ? R : never;

function createUser() {
  return { id: 1, name: "Tom" };
}

type User = MyReturnType<typeof createUser>;
```

> Q1：什么是分布式条件类型？

当条件类型左侧是裸类型参数时，遇到联合类型会自动逐个分发。

```ts
type ToArray<T> = T extends any ? T[] : never;
type R = ToArray<string | number>; // string[] | number[]
```

如果不想分发，可以包一层元组：

```ts
type NoDistribute<T> = [T] extends [any] ? T[] : never;
```

> Q2：`infer` 能用在哪里？

`infer` 只能用在条件类型的 `extends` 子句中，用来提取函数返回值、参数、Promise 内部类型、数组元素类型等。

```ts
type ElementType<T> = T extends (infer Item)[] ? Item : never;
type A = ElementType<string[]>; // string
```

易错点：`infer` 不是运行时推断，它只是类型层面的模式匹配。

## 8. 映射类型

映射类型可以遍历 key，批量生成新类型。很多工具类型都是基于映射类型实现的。

```ts
type MyPartial<T> = {
  [K in keyof T]?: T[K];
};

type MyReadonly<T> = {
  readonly [K in keyof T]: T[K];
};
```

还可以用 `as` 做 key 重映射：

```ts
type PrefixKeys<T> = {
  [K in keyof T as `api_${string & K}`]: T[K];
};

type ApiUser = PrefixKeys<{ id: number; name: string }>;
// { api_id: number; api_name: string }
```

> Q1：映射类型能解决什么问题？

它能避免重复声明相似结构。例如把所有字段变可选、只读、可空，或者批量改 key 名。

> Q2：`+?`、`-?`、`readonly`、`-readonly` 是什么？

它们是映射类型中的修饰符，用来添加或移除可选、只读属性。

```ts
type RequiredMutable<T> = {
  -readonly [K in keyof T]-?: T[K];
};
```

易错点：映射类型默认遍历的是 key，不是运行时对象。

## 9. 常用工具类型

工具类型是 TS 内置的类型加工函数，能减少重复类型声明。

```ts
type User = {
  id: number;
  name: string;
  age?: number;
};

type UserPatch = Partial<User>;
type UserPreview = Pick<User, "id" | "name">;
type UserWithoutAge = Omit<User, "age">;
type UserMap = Record<string, User>;
```

常见工具类型：

| 工具类型 | 作用 |
| --- | --- |
| `Partial<T>` | 所有属性变可选 |
| `Required<T>` | 所有属性变必选 |
| `Readonly<T>` | 所有属性变只读 |
| `Pick<T, K>` | 选择部分属性 |
| `Omit<T, K>` | 排除部分属性 |
| `Record<K, T>` | 构造 key-value 对象类型 |
| `Exclude<T, U>` | 从联合类型中排除 |
| `Extract<T, U>` | 从联合类型中提取 |
| `NonNullable<T>` | 排除 `null` 和 `undefined` |
| `Parameters<T>` | 提取函数参数元组 |
| `ReturnType<T>` | 提取函数返回值 |

> Q1：`Partial`、`Pick`、`Omit` 分别适合什么场景？

`Partial` 适合更新表单、补丁参数；`Pick` 适合只暴露白名单字段；`Omit` 适合从完整模型里去掉敏感字段或不需要字段。

```ts
type UpdateUserDto = Partial<User>;
type PublicUser = Pick<User, "id" | "name">;
type SafeUser = Omit<User, "age">;
```

> Q2：`Exclude`、`Extract`、`NonNullable` 和函数类工具怎么用？

它们主要处理联合类型和函数类型。

```ts
type Status = "idle" | "loading" | "success" | "error";
type Finished = Exclude<Status, "idle" | "loading">; // "success" | "error"
type OnlyError = Extract<Status, "error" | "warning">; // "error"
type Value = NonNullable<string | null | undefined>; // string

type Fn = (id: number, name: string) => boolean;
type Args = Parameters<Fn>; // [id: number, name: string]
type Ret = ReturnType<Fn>; // boolean
```

易错点：工具类型不会改变运行时数据，只是改变编译期类型。

## 面试速查

| 主题 | 一句话记忆 |
| --- | --- |
| 基础类型 | `unknown` 比 `any` 安全，`never` 表示不可能正常返回 |
| `interface` / `type` | 对象模型偏 `interface`，类型组合偏 `type` |
| 泛型 | 保留输入输出之间的类型关系 |
| 联合 / 交叉 | 联合是“或”，交叉是“且” |
| 类型守卫 | 用运行时判断帮助 TS 缩小类型 |
| `keyof` / `typeof` | 一个取 key，一个从值取类型 |
| 条件类型 / `infer` | 类型层面的 if 和模式提取 |
| 映射类型 | 遍历 key 批量生成新类型 |
| 工具类型 | 内置类型加工函数，核心是复用类型变换 |
