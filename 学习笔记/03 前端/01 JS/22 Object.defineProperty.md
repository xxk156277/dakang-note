`Object.defineProperty` 用来给对象新增 / 修改属性，精准配置属性的可枚举、可修改、可删除以及存取拦截

```js
Object.defineProperty(obj, "key", {
	// 数据描述符
	value: 属性值,
	writable: true / false, // 是否可修改
	enumerable: true / false, // 是否可遍历
	configurable: true / false, // 是否可删除、重新配置
	// 存取描述符（和value、writable互斥）
	get() {},
	// 获取属性时触发
	set(val) {},
	// 修改属性时触发
});
```

### Object.defineProperty和Proxy的区别
#### 作用目标

**Object.defineProperty**
针对**对象的单个属性**进行定义 / 劫持，一次只能操作一个键。想要监听多个属性必须循环遍历所有属性逐个绑定。
 **Proxy**
 直接代理**整个目标对象**，对对象任意属性的读取、修改、删除、遍历等操作都会被拦截，无需逐个绑定属性。

#### 操作范围

**Object.defineProperty**
仅能拦截属性的**读取（get）**、** 赋值（set）** 两种操作；
无法监听：新增属性、删除属性、`in`判断、`for...in`遍历、数组长度修改、函数调用等行为。

**Proxy**
提供 13 种捕获器，可以拦截绝大多数对象操作：属性读写、属性新增 / 删除、`in`、`Object.keys`、数组操作、函数调用、原型修改等，拦截能力全面。


### 为什么Proxy的性能更好？
因为Proxy不需要遍历。

