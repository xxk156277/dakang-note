内部每个 promise 永远 resolve，所以外层 all 不会失败。

允许部分失败，需要统计全部结果
- 批量导入数据、批量发短信，区分成功 / 失败条数
- 批量加载图片、埋点上报，失败单独记录日志

#### 如何理解每个 promise 永远 resolve，所以外层 all 不会失败

`.then()` 只要回调里没有手动抛出错误、没有返回 `reject` 的 Promise，**一定会返回一个全新的 fulfilled 成功态 Promise**。



```js
Promise.allSettled = function (promises) {
	// 1. 转成数组，兼容所有可迭代对象 
	const promiseArr = Array.from(promises);
	
	// 2. 遍历每一项，统一包装成永远成功的 Promise，返回标准结果对象
	const settledList = promiseArr.map((promise) => {
		return Promise.resolve(promise).then(
			(value) => {
				return { status: "fulfilled", value };
			},
			(reason) => {
				return { status: "rejected", reason };
			}
		);
	});
	
	return Promise.all(settledList)
};
```
