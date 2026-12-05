---
tags:
  - JavaScript
  - ES6
  - Proxy
  - Vue3
---
### JS Proxy 底层原理完整通俗讲解

### 一、核心本质

`new Proxy(target, handler)` 本质是创建一个**透明包装层**：
1. `target`：真实原始对象（数据本体）
2. `proxy`：对外暴露的替身，你所有读写、删除、调用操作都作用在它身上
3. `handler`：拦截规则表，proxy 会把所有操作转发给 handler 对应的捕获函数，捕获器执行完再决定要不要操作原 target

#### 一句话原理

**所有对 proxy 的操作不会直接碰原对象，JS 引擎会先匹配 handler 里对应的捕获方法，由我们手动控制对原对象的读写行为。**

### 二、引擎执行流程

#### 以读取属性 `proxy.name` 举例

1. 执行 `proxy.name`，JS 识别这是「读取对象属性」操作
2. 引擎去 proxy 绑定的 handler 中查找 `get` 捕获器
3. 如果存在 `get(target, prop, receiver)`，就执行我们写的自定义代码
4. 我们在 get 内部手动访问 `target[prop]` 获取原始值并返回
5. 如果 handler 没写 get，引擎直接返回原对象属性，无拦截

#### 修改属性 `proxy.age = 18` 流程

1. 赋值操作触发 `set(target, prop, value, receiver)`
2. 可在校验、打印日志后给 target 赋值
3. set 必须返回布尔值 `true`，否则引擎抛出严格模式报错

### 三、receiver 参数是什么（关键原理点）

get/set 第三个参数 `receiver` 永远指向**当前代理对象 proxy**。

作用：处理继承场景，保证 `this` 指向代理而非原 target，解决原型链属性拦截失效问题。

示例：

```js
const raw = { a: 1 };
const p = new Proxy(raw, {
    get(target, key, receiver) {
        console.log(receiver === p); // true
        return Reflect.get(target, key, receiver);
    }
});
```

### 四、Reflect 与 Proxy 配套原理（官方标准搭配）

Proxy 的每一个捕获器，都对应 `Reflect` 上同名静态方法：

- `handler.get` ↔ `Reflect.get`
- `handler.set` ↔ `Reflect.set`
- `handler.deleteProperty` ↔ `Reflect.deleteProperty`

#### 为什么要用 Reflect，而不是直接 `target[key]`？

1. Reflect 能完美传递 receiver，保证原型链、getter/setter 的 this 正确
2. set、delete 会返回操作成功布尔值，适配 Proxy 捕获器返回规范
3. 统一 API，标准化对象操作，避免 `Object.defineProperty` 各类怪异行为

#### 标准规范写法（工程、Vue3 源码统一）

```js
new Proxy(obj, {
    get(t, k, r) {
        // 自定义逻辑
        return Reflect.get(t, k, r);
    },
    set(t, k, v, r) {
        // 校验逻辑
        return Reflect.set(t, k, v, r);
    }
});
```

### 五、为什么 Proxy 能解决 Object.defineProperty 的缺陷（底层差异）

#### Object.defineProperty 原理

给对象**单个属性**添加 getter/setter，只能监听已存在属性；新增属性、删除属性、数组下标修改、数组 push/pop 完全无法监听，必须递归遍历所有属性。

#### Proxy 底层优势原理

Proxy 是**对象级拦截**，引擎在对象操作入口统一拦截：

1. 新增属性 `proxy.b = 2` → 触发 set
2. 删除属性 `delete proxy.a` → 触发 deleteProperty
3. 数组操作 `proxyArr[0] = 9` / `proxyArr.push(10)` → 全部触发 set
4. 判断属性 `'a' in proxy` → 触发 has
5. 函数调用、new 实例化都能拦截

### 六、Proxy 拦截生效的限制（底层机制短板）

#### 1. 只能代理引用类型

原始值 `number/string/null/undefined/boolean` 无法被代理，必须包裹对象。

#### 2. 浅代理

引擎仅拦截直接挂在 target 第一层的属性；嵌套对象内部操作不会触发捕获器。

```js
const raw = { info: { name: 'xx' } };
const p = new Proxy(raw, { get() {} });
p.info.name = 1; // 不会触发 set，因为 info 是原始子对象，没被代理
```

解决方案：递归代理（Vue3 reactive 内部就是递归/懒递归创建子 Proxy）。

#### 3. 无法代理部分内置对象

Map、Set、Date、RegExp 等内置实例部分内部操作不走 Proxy 捕获器，需要特殊兼容。

#### 4. 原始 target 不受拦截

直接操作 `raw.name`，完全绕过 proxy，不会执行 handler。

### 七、Vue3 reactive 基于 Proxy 的完整原理链路

1. 传入原始数据对象，创建 Proxy 包装
2. get 捕获器：收集当前正在执行的渲染副作用（依赖收集）
3. set 捕获器：数据修改后，触发之前收集的副作用函数（更新视图）
4. 嵌套对象读取时，递归对子对象再次创建 Proxy（深度响应）

### 八、极简原理图文字版

```
开发者操作 proxy.xxx
        ↓
JS 引擎拦截 → 匹配 handler 对应捕获器（get/set）
        ↓
捕获器内自定义逻辑（校验/日志/依赖收集）
        ↓
Reflect.xxx(target, key, receiver)
        ↓
真正修改/读取原始 target 对象
        ↓
结果返回给开发者
```
