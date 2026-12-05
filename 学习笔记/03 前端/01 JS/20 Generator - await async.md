Generator 函数可以说是 Iterator 接口的具体实现方式。Generator 最大的特点就是可以控制函数的执行。

**`function*`** 
用来声明一个函数是生成器函数，它比普通的函数声明多了一个`*`,`*`的位置比较随意可以挨着  `function`  关键字，也可以挨着函数名
**`yield`** 
产出的意思，这个关键字只能出现在生成器函数体内，但是生成器中也可以没有`yield`  关键字，**函数遇到  `yield`  的时候会暂停，并把  `yield`  后面的表达式结果抛出去**
**`next`**
作用是将代码的控制权交还给生成器函数

```js
function* foo(x) {
	let y = 2 * (yield x + 1);
	let z = yield y / 3;
	return x + y + z;
}

let it = foo(5);
console.log(it.next()); // => {value: 6, done: false}
// 传入的参数等于上一个 yield 的返回值，如果你不传参，yield 永远返回 undefined
console.log(it.next(12)); // => {value: 8, done: false}
console.log(it.next(13)); // => {value: 42, done: true}
```

注意：

```text
- it 是一个**Generator实例**
- it.__proto__ 指向 Generator 原型对象
- next 就是 Generator 原型对象提供的方法
```
### async/await

generator 函数的语法糖

```js
async function add(){
	await xx
	ddddd
}
相当于 Promise.resolve(xx).then(()=>{ddddd})
```

小知识点：
```js
a = await 10 + a // 先计算 10+a 然后是await
```

### async、await函数的实现

![[await async]]