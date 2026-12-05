## 练习

```js
class Scheduler {
	constructor(limit) {
		this.limit = limit;
		this.running = 0; // 当前正在运行的任务数
		this.queue = []; // 等待执行的任务队列
	}

	// 添加一个任务，返回一个 Promise，该 Promise 会在任务执行完成后 resolve
	async add(taskFn) {
		// todo
	}
}
```




所有任务缺一不可，一个失败全部作废
- 页面初始化：用户信息、权限、配置三个接口同时请求，缺一不可
- 批量提交表单 / 批量上传，任意失败整体回滚

#### 为什么队列执行要用Promise.resolve 方法

- 直接 `item.then` 只能处理 Promise，普通值会报错；
- `Promise.resolve(item)` 统一标准化所有元素，兼容：Promise、普通值、thenable 对象；
- 如果本身就是 Promise，不会额外创建实例，几乎无性能开销；

#### 为什么用下标赋值不用 push？

保证结果顺序和输入一致

#### 为什么用count计数

因为res是下标统计，可能会是稀疏数组，导致通过length判断不准

####  空数组返回什么？
`Promise.resolve([])`


```js
Promise.all = function (promises) {
	// 转为数组，兼容所有可迭代对象：Set、Generator、数组等 
	const promiseArr = Array.from(promises);


	return new Promise((resolve, reject) => {
		const res = [];

		let count = promiseArr.length;
		if (count === 0) return resolve(res);

		function success(index, result) {
			res[index] = result;
			// 为什么用count计数，因为res是下标统计，可能会是稀疏数组
			count--;
			if (count === 0) {
				return resolve(res);
			}
		}

		promiseArr.forEach((item, idx) => {
			Promise.resolve(item)
				.then((value) => {
					success(idx, value);
				})
				.catch((err) => reject(err));
		});
	});
};
```




