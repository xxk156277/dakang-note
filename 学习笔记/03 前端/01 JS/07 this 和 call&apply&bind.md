# 总结

`this`执行主体，谁把它执行的和在哪创建的在哪执行的都没有必然的关系
- 函数执行，看方法前面是否有点，没有点`this`是`window`(严格模式下是`undefined`)，有点，点前面是谁·this·就是谁
- 给当前元素的某个事件行为绑定方法，当事件行为触发，方法中的this是当前元素本身（排除`attachEvent`）
- 构造函数体中`this`是当前类的实例
- 箭头函数中没有执行主体，所用到的this都是所处上下文中的`this`
- 可以基于`Function.prototype`上的`call/apply/bind`改变`this`指向

# 1. 默认绑定（独立函数调用）

函数作为普通函数直接调用，例如 `fn()`，没有通过对象、没有 `call/apply/bind`、没有 `new`。

| 环境                  | `this`                        |
| ------------------- | ----------------------------- |
| 非严格模式               | `window`（浏览器）/ `global`（Node） |
| 严格模式 `'use strict'` | `undefined`                   |
|                     |                               |

```javascript
function fn() {
	console.log(this);
}
fn(); // 非严格 → window；严格 → undefined
```

类方法、ES module 顶层默认严格，所以类里单独拆出来的方法当回调调，`this` 常常是 `undefined`。

# 2. 隐式绑定（谁调用，指向谁）

通过对象属性调用：`obj.foo()`，函数体内的 `this` 指向 `obj`（调用时的那个对象，不是定义时的）。

```javascript
const obj = {
	name: "a",
	getName() {
		return this.name;
	},
};
obj.getName(); // this → obj

const fn = obj.getName;
fn(); // 隐式丢失 → 退回默认绑定（严格下 undefined）
```

### 面试常考点 - 丢失隐式绑定

关键：看真正调用时，`getName` 前面有没有 `obj`
把方法赋给变量、当回调传参，会丢失隐式绑定，所以要 `bind` / 箭头函数 / 包装一层。
```javascript
setTimeout(obj.getName, 0); // 同样丢 this，this是undefined或者window
```
`obj.getName` 取出来的只是一段函数逻辑的引用。你把引用传出去，和 `obj` 的联系就断了。等到 `setTimeout` 调用它时，它就是裸函数独立调用，`this` 自然丢失。
```js
setTimeout(()=>obj.getName(), 0); // this没有丢失
```
箭头函数通过闭包抓住了 `obj` 这个变量，调用时写成 `obj.getName()`——执行的那一刻，JavaScript 看到的是"对象.方法()"，隐式绑定生效，`this` = `obj`。

### 隐式绑定优先级：
若链式调用 `obj1.obj2.fn()`，`this` 指向直接调用者 `obj2`，不是更外层的 `obj1`。



# 3. 显式绑定（call / apply / bind）

人为指定 `this`：

```javascript
fn.call(ctx, arg1, arg2);
fn.apply(ctx, [arg1, arg2]);
const bound = fn.bind(ctx); // 返回新函数，this 永久绑到 ctx
```

`bind` 还会预置参数；`new boundFn()` 时 `this` 指向新实例（`bind` 的 `thisArg` 对 `new` 无效，这是进阶点）。

### 对比表

|            | `call`                    | `apply`                    | `bind`                    |
| ---------- | ------------------------- | -------------------------- | ------------------------- |
| 是否立即执行 | ✅ 立即                      | ✅ 立即                       | ❌ 返回新函数                   |
| 优先级    |                           |                            | 最高                        |
| 传参方式   | 逐个逗号 `fn.call(ctx, a, b)` | 数组 `fn.apply(ctx, [a, b])` | 逐个逗号 `fn.bind(ctx, a, b)` |
| 返回值    | 函数的返回值                    | 函数的返回值                     | 一个绑定了 `this` 的新函数         |
| 典型场景   | 借方法、构造函数继承                | 参数不确定/已有数组                 | 回调固定 `this`、柯里化           |

### bind绑定后不可修改

```js
let a = {}
let fn = function () { console.log(this) }
fn.bind().bind(a)() // => ?
```
this指向window，bind() = this -> window

![[bind&apply&call]]

# 4. new 绑定

`new Fn()` 时：

1. 创建新对象，原型链挂上 `Fn.prototype`
2. 执行构造函数，`this` 指向这个新对象
3. 若构造函数没返回对象，则返回这个新对象；若返回了对象，则返回该对象（覆盖默认）

```javascript
function Person(name) {
	this.name = name;
}
const p = new Person("Tom"); // this → p
```

优先级（常考）：`new` 高于 `bind/call/apply`（对同一个函数而言，用 `new` 调用时以 new 为准）。

## 5. 箭头函数：词法 `this`（没有自己的 this）

箭头函数没有自己的 `this`、`arguments`、`super`、`new.target`（不能当构造函数 `new`）。

`this` 在定义时从外层作用域捕获，之后怎么调用都不变。

```javascript
const obj = {
	name: "a",
	getName: () => this.name, // this 是外层（模块/函数）的 this，不是 obj
	getName2() {
		setTimeout(() => {
			console.log(this.name); // this 继承 getName2 的 this → obj
		}, 0);
	},
};
```

面试一句话：箭头函数适合「要固定外层 `this`」的回调；不适合当对象方法（除非你就是想绑外层 `this`）。


# 6. 优先级

从高到低（同一次调用里）：

1. `new`
2. 显式：`call` / `apply` / `bind`
3. 隐式：`obj.fn()`
4. 默认：`fn()`
5. 箭头函数：不参与这套，只看定义处外层的 `this`

