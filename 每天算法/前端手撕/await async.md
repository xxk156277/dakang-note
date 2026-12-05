- `async` 函数 = 自动执行的 Generator
- `await` 后面必须跟 Promise
- 原理：**递归执行 Generator，直到 done 为 true**

### 1. async/await 做了什么？

- 把 **Generator + Promise** 封装成自动执行器
- 用**同步写法**处理异步逻辑
- 代码更简洁、可读性更高

### 2. 手写核心逻辑

1. 接收 Generator 函数
2. 返回新 Promise
3. 递归调用 `next()` 执行迭代器
4. 等待 Promise 完成后继续执行
5. 结束时 resolve 结果，错误 reject

```js
function MyAsync(genFn) {
	return new Promise((resolve, reject) => {
		// 创建迭代生成器 - Generator 实例
		const g = genFn();

		// 如果done是false，就递归调用next，并通过 Promise 处理
		function next(data) {
			try {
				const { value, done } = g.next(data);

				if (done) {
					return resolve(value);
				}

				Promise.resolve(value)
					.then((res) => next(res))
					.catch(reject);
			} catch (err) {
				reject(err);
			}
		}

		next();
	});
}

// 手写 async 自动执行器
function fetchData() {
	return new Promise((resolve) => {
		setTimeout(() => resolve("数据加载完成"), 1000);
	});
}
function fetchDataError() {
	return new Promise((resolve, reject) => {
		setTimeout(() => reject("数据加载失败"), 1000);
	});
}

function* gen() {
	console.log("开始请求");
	const resSuccess = yield fetchData();
	console.log(resSuccess);
	const resError = yield fetchDataError();
	console.log(resError);
	return "函数执行完成";
}

const asyncFn = MyAsync(gen);

asyncFn
	.then((res) => console.log("最终结果：", res))
	.catch((err) => console.log("捕获错误：", err));
```

```js
// 手写 async 自动执行器
function fetchData() {
	return new Promise((resolve) => {
		setTimeout(() => resolve("数据加载完成"), 1000);
	});
}
function fetchDataError() {
	return new Promise((resolve, reject) => {
		setTimeout(() => reject("数据加载失败"), 1000);
	});
}


async function getData() {
	console.log("开始请求");
	const resSuccess = await fetchData();
	// 对应 yield console.log(resSuccess);
	const resError = await fetchDataError();
	// 对应 yield console.log(resError);
	return "函数执行完成";
}
// 调用
const asyncFn = getData();
```
