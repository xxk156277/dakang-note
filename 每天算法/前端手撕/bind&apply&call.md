---
tags:
  - JavaScript
  - 手写题
  - call
  - apply
  - bind
---

### call：立刻调用，逐个传参

使用一个指定的 this 和若干参数，调用某个方法。

```js
fn.call(obj, a, b);
```

等价思路：

- 把 fn 临时挂到 obj 上
- 用 `obj.fn(a, b)` 执行
- 执行完删掉临时属性

```js
// this 就是 fn
Function.prototype.myCall = function (context, ...args) {
    // 把 context 变成对象
    context = context == null ? globalThis : Object(context);
    const key = Symbol("fn");
    context[key] = this;
    // 相当于 context.fn，fn 内部的 this 指向 context
    const res = context[key](...args);
    // 删除属性
    delete context[key];
    return res;
};
```

### apply：立刻调用，数组传参

apply 通过点调用，所以 this 表示 fn。

```js
Function.prototype.myApply = function (context, args) {
    context = context == null ? globalThis : Object(context);
    const key = Symbol("fn");
    context[key] = this;
    const res = args ? context[key](...args) : context[key]();
    delete context[key];
    return res;
};
```

### bind：之后再调，返回新函数，绑定 this 和参数

`bind()` 会返回一个新函数。当这个函数被调用时，`bind()` 会将第一个参数作为它运行时的 this，并将之后的一系列参数作为新函数的参数。

```js
const newFn = fn.bind(obj, 1);
newFn(2);
```

- 不立即执行
- 返回新函数
- 可以预置参数
- 支持 `new` 调用时忽略绑定的 `this`

#### 简单版

```js
Function.prototype.myBind = function (context, ...presetArgs) {
    const fn = this;
    return function (...laterArgs) {
        return fn.apply(context, [...presetArgs, ...laterArgs]);
    };
};
```

### bind 支持 new

```js
Function.prototype.myBind = function (context, ...presetArgs) {
    const fn = this;

    function boundFn(...laterArgs) {
        // 当前这个 boundFn 是不是被 new 调用的？
        const isNew = this instanceof boundFn;
        const thisArg = isNew ? this : context;
        return fn.apply(thisArg, [...presetArgs, ...laterArgs]);
    }

    boundFn.prototype = Object.create(fn.prototype);

    return boundFn;
};
```

#### 为什么 bind 的 this 会被 new 打断？

`new` 的优先级高于 `bind` 的 `this` 绑定规则：

1. `new` 执行时会新建空实例，强制把构造函数内 `this` 指向该实例；
2. 语言规范规定：当绑定函数被用作构造函数时，忽略 `bind` 传入的第一个绑定上下文；
3. 只保留预先绑定的参数列表，参数依然会正常使用。

### new 一个 bind 过的函数的场景

先说核心特性回顾 `new` 绑定后的函数：

1. **预先绑定的 `this` 上下文会失效**；
2. **预设的参数依然有效**，会拼在调用参数前面；
3. 本质只是**固定构造函数的部分入参**，不绑定实例的 `this`。

#### 场景 1：构造函数固定部分参数，批量创建同类实例

有一个通用构造函数，多个实例大部分参数都相同，只有个别参数不一样，可以用 `bind` 提前固化公共参数，生成一个简化的构造器。

```js
function Car(brand, color, price) {
    this.brand = brand;
    this.color = color;
    this.price = price;
}

// 想批量创建奔驰车：品牌固定为奔驰
const BenzCar = Car.bind(null, "奔驰");

// 只需要传剩下两个参数
const car1 = new BenzCar("黑色", 300000);
const car2 = new BenzCar("白色", 350000);

console.log(car1.brand); // 奔驰
```

- `bind` 第一个参数 `null` 本来想绑定 `this`，但 `new` 时直接失效；
- 后面预置的 `'奔驰'` 参数永久生效，实现**构造函数偏函数**。

#### 场景 2：封装业务固定配置，简化重复传参

后端请求类、数据库模型、SDK 实例封装：

```js
function Request(baseUrl, path, params) {
    this.baseUrl = baseUrl;
    this.path = path;
    this.params = params;
}

// 预置后端基础域名，统一请求前缀
const ApiRequest = Request.bind(null, "https://api.xxx.com");

// 业务里只需要传接口路径、参数
const userReq = new ApiRequest("/user/list", { page: 1 });
const orderReq = new ApiRequest("/order/list", { page: 1 });
```

好处：全局基础地址只绑定一次，不用每次 new 都重复传入。

#### 场景 3：继承时固定父类构造参数

在手写继承、封装工具类时，把子类统一要传给父类的参数提前绑定，减少子类重复编码。

```js
function BaseModel(tableName, data) {
    this.table = tableName;
    this.data = data;
}

// 用户表模型，固定表名 user
const UserModel = BaseModel.bind(null, "user");
// 订单表模型
const OrderModel = BaseModel.bind(null, "order");

const u = new UserModel({ name: "张三" });
const o = new OrderModel({ id: 1 });
```

### 为什么不用直接封装新函数，要用 bind + new？

1. 保留原构造函数的原型链关系：`new BenzCar()` 的实例依然能访问 `Car.prototype` 上的方法；如果自己手写一层包装函数，需要手动维护原型，容易出错。
2. 极简实现**构造函数偏函数**，一行代码固化前置参数，不需要重复写包装层。

### 避坑：不要想用 bind 给构造函数绑定 this

```js
const obj = { a: 1 };
const Fn = Person.bind(obj);
const ins = new Fn();
```

这里 `this` 不会指向 `obj`，而是指向新建实例，**想用 bind 绑定构造函数实例 this 是做不到的**，这也是规范设计：实例的 `this` 必须由 `new` 全权控制。

### 面试精简总结

1. 核心用途：**构造函数做偏函数，提前固化前置参数，批量创建配置相同的实例**；
2. `bind` 的 `this` 绑定失效，预设参数保留；
3. 典型场景：统一基础配置、批量生成同类型实例、封装模型/SDK 请求类；
4. 优势：保留原原型链，代码极简，避免重复传参。
