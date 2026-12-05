---
tags:
  - JavaScript
  - ES6
  - Reflect
  - Proxy
---
### 一、Reflect 是什么

`Reflect` 是 ES6 内置的**静态工具对象**，专门提供一套统一、标准化的 API，用来**操作对象**。所有方法都是静态方法，不能 new，直接 `Reflect.xxx()` 调用。

#### 核心定位

1. 把原本分散在 `Object`、运算符、原型上的对象操作，统一收拢到 Reflect；
2. **完美配套 Proxy 捕获器**：Proxy 每一个捕获器，Reflect 都有同名方法，参数顺序完全对应；
3. 修复老式对象操作各种怪异报错、返回值不统一的问题。

### 二、解决了哪些旧 API 的痛点

#### 1. 老式操作返回值混乱

```js
// 旧写法：赋值失败直接抛异常，需要 try catch
Object.defineProperty(obj, 'a', { value: 1, writable: false });
obj.a = 2; // 严格模式直接报错

// Reflect：统一返回布尔值，不会粗暴抛错
const ok = Reflect.set(obj, 'a', 2);
console.log(ok); // false 赋值失败
```

#### 2. this 指向丢失（Proxy 最关键）

直接 `target[key]` 读取属性时，如果原对象有 getter，getter 内部 this 指向**原 target**；用 `Reflect.get(target, key, receiver)`，可以手动指定 this 为 `receiver`（代理对象），原型链场景不会失效。

#### 3. 函数调用、new 实例化语法零散

```js
// 旧
fn.call(ctx, 1, 2)
new Fn(1, 2)

// Reflect 统一
Reflect.apply(fn, ctx, [1, 2])
Reflect.construct(Fn, [1, 2])
```

### 三、Reflect 与 Proxy 一一对应（重点）

Proxy handler 有多少个捕获器，Reflect 就有多少个同名方法，参数顺序完全对齐：

| Proxy 捕获器                | Reflect 对应方法                                     | 作用     |
| ------------------------ | ------------------------------------------------ | ------ |
| get                      | `Reflect.get(target, prop, receiver)`            | 读取属性   |
| set                      | `Reflect.set(target, prop, value, receiver)`     | 修改属性   |
| deleteProperty           | `Reflect.deleteProperty(target, prop)`           | 删除属性   |
| has                      | `Reflect.has(target, prop)`                      | in 判断  |
| apply                    | `Reflect.apply(target, thisArg, args)`           | 函数调用   |
| construct                | `Reflect.construct(target, args, newTarget)`     | new 实例 |
| ownKeys                  | `Reflect.ownKeys(target)`                        | 获取所有键  |
| getOwnPropertyDescriptor | `Reflect.getOwnPropertyDescriptor(target, prop)` | 获取属性描述 |
| defineProperty           | `Reflect.defineProperty(target, prop, desc)`     | 定义属性   |
| preventExtensions        | `Reflect.preventExtensions(target)`              | 禁止扩展   |
| isExtensible             | `Reflect.isExtensible(target)`                   | 是否可扩展  |
| getPrototypeOf           | `Reflect.getPrototypeOf(target)`                 | 获取原型   |
| setPrototypeOf           | `Reflect.setPrototypeOf(target, proto)`          | 设置原型   |

### 四、高频方法详解

#### 1. Reflect.get(target, prop, receiver)

读取对象属性，第三个参数可选，指定 getter 内的 this。

```js
const obj = {
    get name() { return this; }
};
const proxy = new Proxy(obj, {});
Reflect.get(obj, "name");       // this = obj
Reflect.get(obj, "name", proxy); // this = proxy
```

> Proxy get 捕获器必须传 receiver 给 Reflect.get，否则继承、getter 逻辑会出错。

#### 2. Reflect.set(target, prop, value, receiver)

赋值属性，返回布尔代表是否成功。

Proxy set 标准写法：

```js
set(target, key, val, receiver) {
    // 校验逻辑...
    return Reflect.set(target, key, val, receiver);
}
```

#### 3. Reflect.has(target, prop)

等价于 `prop in target`，返回布尔。

```js
Reflect.has({ a: 1 }, 'a'); // true
```

#### 4. Reflect.deleteProperty(target, prop)

等价于 `delete target.prop`，返回布尔。

#### 5. Reflect.apply(func, thisArg, args)

替代 call / apply：

```js
Reflect.apply(Math.max, null, [1, 5, 3]); // 5
```

#### 6. Reflect.construct(Fn, args)

替代 new：

```js
function Person(name) { this.name = name; }
const p = Reflect.construct(Person, ["小明"]);
```

### 五、为什么写 Proxy 一定要用 Reflect，不用 target[prop]？

#### 反例（错误写法）

```js
const raw = {
    get msg() {
        console.log(this);
        return "test";
    }
};

const p = new Proxy(raw, {
    get(target, key) {
        return target[key]; // 直接取，this 是 raw，不是 proxy
    }
});

p.msg; // 打印 raw 对象
```

#### 正确标准写法

```js
get(target, key, receiver) {
    return Reflect.get(target, key, receiver);
}
```

读取时 `this` 指向 proxy，保证原型链、getter/setter 逻辑完全正常，这也是 Vue3 reactive 源码统一使用 Reflect 的原因。

### 六、Reflect 其他特点

1. 所有方法返回值标准化：操作成功返回 true，失败 false，不会随意抛出异常；
2. 参数顺序统一，比 Object API 更规范；
3. 没有构造函数，不能实例化：`new Reflect()` 报错；
4. 只处理对象相关操作，不做其他功能；
5. 兼容所有 Proxy 捕获器场景，是代理层操作原对象的标准中介。

### 七、一句话总结

- **Proxy**：**拦截**对象所有操作；
- **Reflect**：**安全、标准地执行**原本被拦截的对象操作，配套 Proxy 修复 this、返回值等各类坑。
