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



## 1. 概念与形态

|          | **asyncPool**                                     | **Schedule 类**                                                               |
| -------- | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| 形态     | 一个函数（通常接收任务数组，一次性并发执行）      | 一个类（实例化后可以动态添加任务）                                            |
| 任务来源 | 任务列表在执行前已完全确定（静态）                | 任务可以随时动态添加（动态）                                                  |
| 调用方式 | `asyncPool(limit, array, fn)`  一次性传入所有任务 | `scheduler.add(() => task)`  逐个添加任务                                     |
| 返回值   | 返回一个 Promise，所有任务结束后得到结果数组      | 通常不返回总结果数组，每个  `add`  返回该任务对应的 Promise，由调用方自己处理 |

**简单理解：**

- `asyncPool`  是“我有一批任务，你帮我用最大并发数跑完”。
- `Schedule`  类是“我要持续不断地给你任务，你控制着并发帮我执行，每个任务我可能单独等结果”。

## 2. 使用场景

### asyncPool 典型场景

- 你已经有了一个**固定长度的任务列表**（例如从数据库读出的 1000 条记录，需要分批次调用接口）。
- 需要等所有任务完成后统一处理结果。
- 往往在脚本/批处理场景中使用。

### Schedule 类典型场景

- 用户交互触发异步请求，需要对请求做队列和并发限制（例如上传文件、搜索建议的防抖后请求）。
- 爬虫或消息队列消费者，任务源源不断产生，需要控制并发。
- 你需要更灵活的控制：暂停、恢复、清空队列等。

### 一、asyncPool

```js
/**
 - 并发控制器：限制同时执行的异步任务数量
 - @param {number} limit - 最大并发数
 - @param {Array} array - 任务参数数组
 - @param {Function} iteratorFn - 
   异步任务函数，接收 array 的元素，返回 Promise
 - @returns {Promise<Array>} - 按原顺序返回所有任务的执行结果
 */
async function asyncPool(limit, array, iteratorFn) {
	const results = []; // 存放结果，保持顺序
	const executing = new Set(); // 当前正在执行的 Promise（用于并发控制）
	let index = 0; // 当前要取的任务下标
	for (const item of array) {
		// 将任务包装成 Promise，并保存到 executing 中
		const p = Promise.resolve().then(() => iteratorFn(item, index));
		results.push(p); // 先放入结果数组（后续按顺序取值）
		executing.add(p);
		// 当该任务完成后，从 executing 中移除
		p.then(() => {
			executing.delete(p);
		});
		// 当并发数已满时，等待至少一个任务完成
		if (executing.size >= limit) {
			await Promise.race(executing);
		}
	}
	// 等待所有任务完成，并返回结果
	return Promise.all(results);
}
```

测试数据：

```js
// 模拟异步任务：延迟 delay 毫秒后返回 value
function delayTask(value, delay) {
	return new Promise((resolve) => {
		console.log(`[开始] 任务 ${value}，预计耗时 ${delay}ms`);
		setTimeout(() => {
			console.log(`[完成] 任务 ${value}`);
			resolve(value);
		}, delay);
	});
}
// 测试数据
const tasks = [
	{ id: 1, delay: 1000 },
	{ id: 2, delay: 500 },
	{ id: 3, delay: 300 },
	{ id: 4, delay: 800 },
	{ id: 5, delay: 200 },
];

(async () => {
	console.log("===== 并发限制为 2 =====");
	const results = await asyncPool(2, tasks, (task, index) => {
		return delayTask(`第${index + 1}个任务 (id=${task.id})`, task.delay);
	});
	console.log("最终结果:", results);
})();
```

### 二、Scheduler 类

```js
class Scheduler {
	constructor(limit) {
		this.limit = limit;
		this.running = 0; // 当前正在运行的任务数
		this.queue = []; // 等待执行的任务队列
	}

	// 添加一个任务，返回一个 Promise，该 Promise 会在任务执行完成后 resolve
	add(taskFn) {
		return new Promise((resolve, reject) => {
			const runTask = () => {
				this.running++;
				taskFn()
					.then(resolve, reject)
					.finally(() => {
						this.running--;
						this.next(); // 执行下一个等待的任务
					});
			};

			if (this.running < this.limit) {
				runTask();
			} else {
				this.queue.push(runTask);
			}
		});
	}

	next() {
		if (this.queue.length > 0 && this.running < this.limit) {
			const nextTask = this.queue.shift();
			nextTask();
		}
	}
}

// ---- 使用示例 ----
const scheduler = new Scheduler(2);

const timeout = (time, order) =>
	new Promise((resolve) => setTimeout(() => resolve(order), time));

scheduler.add(() => timeout(1000, 1)).then((res) => console.log(res));
scheduler.add(() => timeout(500, 2)).then((res) => console.log(res));
scheduler.add(() => timeout(300, 3)).then((res) => console.log(res));
scheduler.add(() => timeout(400, 4)).then((res) => console.log(res));
// 输出顺序：2 3 1 4 (并发限制为2)
```




