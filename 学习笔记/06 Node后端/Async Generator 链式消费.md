## 目录

1. [Generator（生成器）基础](#1-generator生成器基础)
2. [Async / Await 基础](#2-async--await-基础)
3. [Async Generator（异步生成器）](#3-async-generator异步生成器)
4. [链式消费](#4-链式消费)
5. [使用场景举例](#5-使用场景举例)
6. [优缺点分析](#6-优缺点分析)
7. [不用的替代方案及对比](#7-不用的替代方案及对比)

## 1. Generator（生成器）基础

### 1.1 普通函数的局限

一个普通函数只能 `return` 一次：

```javascript
function getNumbers() {
	return 1;

	return 2; // ❌ 永远不会执行，函数已经结束
}
```

### 1.2 生成器函数

带 `*` 的函数叫生成器函数，可以**多次返回值**：

```javascript
function* getNumbers() {
	yield 1;

	yield 2;

	yield 3;
}
```

- `yield` — 暂停执行，向外吐出一个值

- 每次 `yield` 后函数暂停，等调用方取走值后再继续

### 1.3 消费生成器

用 `for...of` 消费：

```javascript
for (const n of getNumbers()) {
	console.log(n); // 依次输出 1 → 2 → 3
}
```

### 1.4 手动调用 `.next()`

生成器返回一个迭代器，也可以手动推进：

```javascript
const iterator = getNumbers();

console.log(iterator.next()); // { value: 1, done: false }

console.log(iterator.next()); // { value: 2, done: false }

console.log(iterator.next()); // { value: 3, done: false }

console.log(iterator.next()); // { value: undefined, done: true }
```

每个 `next()` 让函数从上一个 `yield` 处继续执行，直到下一个 `yield` 或函数结束。

### 1.5 可视化比喻

```

函数执行就像在看一段视频：



普通函数： 播放 → → → → 结束（一次性从头播到尾）

生成器函数： 播放 → yield暂停 → 继续 → yield暂停 → 继续 → 结束

^ ^ ^

调用方取走1 取走2 取走3

```

---

## 2. Async / Await 基础

### 2.1 为什么需要异步

JavaScript 是单线程的。如果遇到网络请求、文件读取、数据库查询这类耗时操作，不能原地等待——否则整个线程都卡住了。

**不用 await（同步等待）：**

```javascript
function fetchData() {
	const result = http.get("https://api.example.com/data");

	// 假设 http.get 是同步的，这里会卡住线程几秒钟

	return result;
}
```

**用 async/await（异步等待）：**

```javascript
async function fetchData() {
	const result = await http.get("https://api.example.com/data");

	// await 会"挂起"这个函数，但不阻塞线程

	// 等待期间 JS 引擎可以去做别的事

	return result;
}
```

### 2.2 async 函数总是返回 Promise

```javascript
async function hello() {
	return "world";
}

hello(); // 返回 Promise<'world'>，不是直接返回 'world'

hello().then((msg) => console.log(msg)); // 'world'

const msg = await hello(); // 或者用 await 取值
```

### 2.3 await 的阻塞范围

`await` 只阻塞当前这个 async 函数，不阻塞外部：

```javascript
console.log("开始");

async function task() {
	const result = await fetch("https://api.example.com");

	console.log("拿到结果了");
}

task();

console.log("继续干别的");

// 输出顺序：

// "开始"

// "继续干别的" ← 不等 task 完成

// "拿到结果了" ← fetch 回来之后才打印
```

### 2.4 类比

```

async/await ≈ 你去餐厅点餐：

- 点完餐（发起请求）

- 回座位等着，同时可以做别的事（刷手机）

- 菜做好了叫你（Promise resolve）

- 你去取餐（await 拿到结果）



而不是站在柜台前干等阻塞。

```

---

## 3. Async Generator（异步生成器）

### 3.1 把 Generator + Async 合起来

```javascript
async function* getAsyncNumbers() {
	yield await fetchNumber(1); // 等网络请求回来

	yield await fetchNumber(2); // 等网络请求回来

	yield await fetchNumber(3); // 等网络请求回来
}
```

- `async` — 函数内部可以 `await` 异步操作

- `*` — 函数可以 `yield` 多次返回值

### 3.2 消费 Async Generator

使用 `for await...of`：

```javascript
for await (const n of getAsyncNumbers()) {
	console.log(n); // 依次输出（每次间隔一个网络请求的时间）
}
```

### 3.3 执行流程拆解

```javascript
async function* generate() {
	console.log("① 开始");

	yield await Promise.resolve("A");

	console.log("② 继续");

	yield await Promise.resolve("B");

	console.log("③ 结束");
}

(async () => {
	for await (const value of generate()) {
		console.log("拿到:", value);
	}
})();

// 输出顺序：

// ① 开始

// 拿到: A

// ② 继续

// 拿到: B

// ③ 结束
```

### 3.4 和普通 Generator 的区别

| 特性 | Generator | Async Generator |

|------|-----------|-----------------|

| 声明 | `function*` | `async function*` |

| 内部可用 | `yield` | `yield` + `await` |

| 返回值 | `Iterator` | `AsyncIterator` |

| 消费方式 | `for...of` | `for await...of` |

| 数据源 | 同步数据 | 异步数据（网络、文件等） |

### 3.5 类比

```

普通生成器 = 工厂流水线，零件已经做好了，一个个拿就行

异步生成器 = 工厂流水线，但每个零件需要等原材料到了才能生产

```

---

## 4. 链式消费

### 4.1 什么是链式消费

链式消费是指：**一个 async generator 调用另一个 async generator**，数据像管道一样逐层传递，每层都可以在数据流经时做额外处理。

```

数据源（OpenAI Stream / 文件 / 数据库游标）

↓

中间层（streamInvoke）：拿到原始数据，做格式转换

↓

业务层（streamRun）：拿到格式化数据，做业务处理

↓

最外层调用方：拿到最终数据，渲染到 UI

```

### 4.2 从你的代码看链式

**第 1 层：OpenAI SDK 的 Stream**

```typescript

const stream = await this.client.chat.completions.create({ stream: true });

// 这是一个 AsyncIterable，每次 yield 一个原始 chunk

```

**第 2 层：streamInvoke（中间处理层）**

```typescript

async *streamInvoke(messages, options): AsyncGenerator<string> {

const stream = await this.client.chat.completions.create({ stream: true });



for await (const event of stream) { // ← 从 OpenAI 取数据

const chunk = event.choices[0]?.delta.content;

if (chunk) {

yield chunk; // → 透传给调用方

}

}

}

```

**第 3 层：streamRun（业务处理层）**

```typescript

async *streamRun(input, options): AsyncGenerator<string> {

let fullResponse = "";



for await (const chunk of this.llm.streamInvoke(messages)) { // ← 从 streamInvoke 取

fullResponse += chunk; // 累加完整回复

yield chunk; // → 再透传给更外层

}



this.addMessage(new Message(input, "user"));

this.addMessage(new Message(fullResponse, "assistant"));

}

```

**第 4 层：最外层调用方（比如 UI 渲染）**

```typescript

for await (const chunk of agent.streamRun("你好")) {

display.textContent += chunk; // 实时展示到界面上

}

```

### 4.3 数据流动全过程

```

时间 →→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→→



OpenAI 服务器 发送"你" 发送"好" 发送"世" 发送"界"

↓ ↓ ↓ ↓

streamInvoke yield"你" yield"好" yield"世" yield"界"

↓ ↓ ↓ ↓

streamRun 累加+ 累加+ 累加+ 累加+

yield"你" yield"好" yield"世" yield"界"

↓ ↓ ↓ ↓

UI 显示 显示"你" 显示"好" 显示"世" 显示"界"

```

**关键点**：整个过程是**边生产边消费**的流水线，OpenAI 每生成一个字，UI 上就多显示一个字。

### 4.4 链式的核心特征

1. **逐层透传**：每层拿到数据后，处理完就 `yield` 给上一层，数据不积压

2. **生产消费解耦**：上游只管生产，下游只管消费，中间层只做转换

3. **背压（backpressure）天然支持**：如果消费者处理慢，generator 会自动等待，不会爆内存

### 4.5 类比：餐厅出餐

```

厨房（OpenAI）→ 做一道菜 → 传菜员（streamInvoke）→ 端给客人 → 客人（UI）吃

厨房 做第二道 → 传菜员 端给客人 客人吃

厨房 做第三道 → 传菜员 端给客人 客人吃

```

每道菜好了就端，不等整桌菜做完。

---

## 5. 使用场景举例

### 5.1 AI 流式输出（你的场景）

```javascript
async function* chatWithAI(prompt) {
	const response = await fetch("https://api.openai.com/v1/chat/completions", {
		method: "POST",

		body: JSON.stringify({ stream: true, prompt }),
	});

	const reader = response.body.getReader();

	const decoder = new TextDecoder();

	while (true) {
		const { done, value } = await reader.read();

		if (done) break;

		yield decoder.decode(value); // 收到一个字，吐一个字
	}
}

// 消费方

for await (const text of chatWithAI("讲个故事")) {
	console.log(text); // 逐字打印，像打字机效果
}
```

### 5.2 大文件逐行读取

```javascript
import fs from "fs";

async function* readLines(filePath) {
	const stream = fs.createReadStream(filePath, {
		encoding: "utf-8",
		highWaterMark: 64 * 1024,
	});

	let leftover = "";

	for await (const chunk of stream) {
		const lines = (leftover + chunk).split("\n");

		leftover = lines.pop() ?? "";

		for (const line of lines) {
			yield line; // 读一行，吐一行
		}
	}

	if (leftover) yield leftover;
}

// 读 5GB 的大日志文件，内存占用始终很小

for await (const line of readLines("/var/log/access.log")) {
	if (line.includes("ERROR")) {
		console.log(line);
	}
}
```

### 5.3 数据库分页查询

```javascript
async function* paginateQuery(table, batchSize = 1000) {
	let lastId = 0;

	while (true) {
		const rows = await db.query(
			`SELECT * FROM ${table} WHERE id > ? ORDER BY id LIMIT ?`,

			[lastId, batchSize]
		);

		if (rows.length === 0) break;

		for (const row of rows) {
			yield row; // 查一批，吐一批

			lastId = row.id;
		}
	}
}

// 导出 100 万条用户数据到 CSV

const ws = fs.createWriteStream("users.csv");

for await (const user of paginateQuery("users")) {
	ws.write(`${user.id},${user.name},${user.email}\n`);
}
```

### 5.4 网络爬虫（广度优先）

```javascript
async function* crawl(startUrl) {
	const visited = new Set();

	const queue = [startUrl];

	while (queue.length > 0) {
		const url = queue.shift();

		if (visited.has(url)) continue;

		visited.add(url);

		const response = await fetch(url);

		const html = await response.text();

		const links = extractLinks(html);

		for (const link of links) {
			if (!visited.has(link)) queue.push(link);
		}

		yield { url, html }; // 爬完一个立刻就交出去
	}
}

// 消费方可以边爬边处理

for await (const page of crawl("https://example.com")) {
	console.log(`爬完: ${page.url}，还剩队列中的链接待爬`);

	await saveToDB(page); // 每爬一个就存一个，不占内存
}
```

### 5.5 WebSocket 实时事件

```javascript
async function* listenWebSocket(url) {
	const ws = new WebSocket(url);

	const messageQueue = [];

	let resolve = null;

	ws.onmessage = (event) => {
		if (resolve) {
			resolve(event.data);

			resolve = null;
		} else {
			messageQueue.push(event.data);
		}
	};

	while (ws.readyState !== WebSocket.CLOSED) {
		if (messageQueue.length > 0) {
			yield messageQueue.shift(); // 来一条事件，吐一条
		} else {
			await new Promise((r) => (resolve = r));
		}
	}
}

for await (const msg of listenWebSocket("wss://chat.example.com")) {
	displayMessage(JSON.parse(msg)); // 实时展示聊天消息
}
```

### 5.6 大文件下载 + 边下边存

```javascript
async function* download(url) {
	const response = await fetch(url);

	const reader = response.body.getReader();

	while (true) {
		const { done, value } = await reader.read();

		if (done) break;

		yield value; // 拿到一块二进制数据就吐出去
	}
}

// 下载大文件，避免内存暴涨

const file = fs.createWriteStream("ubuntu.iso");

for await (const chunk of download(
	"https://releases.ubuntu.com/22.04/ubuntu-22.04.iso"
)) {
	file.write(chunk);
}

file.end();
```

---

## 6. 优缺点分析

### 6.1 优点

| 优点 | 说明 |

|------|------|

| **内存友好** | 数据边生产边消费，不需要在内存中攒齐全部数据。处理 5GB 文件，内存还是几 MB |

| **响应及时** | 第一块数据到达就能处理，不用等全部完成。AI 字幕逐字显示就是典型 |

| **天然背压** | 消费者处理慢时，generator 会自动等待，不会爆内存 |

| **代码可读性好** | 用 `for await...of` 消费，逻辑是顺序的，比事件回调容易理解 |

| **组合灵活** | 可以轻松串联多个 generator，每个只做一件事，像 Unix 管道 |

| **资源释放及时** | generator 结束或被 `break` 退出时，可以执行清理逻辑 |

### 6.2 缺点

| 缺点 | 说明 |

|------|------|

| **学习曲线** | 需要理解 generator、迭代器、异步等到概念，对新手不友好 |

| **调试困难** | 断点调试时，generator 在 yield 处暂停恢复，调用栈会变复杂 |

| **错误处理繁琐** | try/catch 在 generator 链中容易遗漏，错误需要层层传递 |

| **不适合小数据** | 如果数据只有几百条，使用 generator 是过度设计，用数组更简单 |

| **序列化困难** | Generator 是运行时对象，不能直接 JSON 序列化或通过网络传输 |

| **第三方库支持有限** | 不是所有库都返回 AsyncIterable，有时需要手动包装 |

### 6.3 什么时候该用

| 应该用 | 不应该用 |

|--------|---------|

| 数据量很大（GB 级文件、百万级数据库记录） | 数据量很小（几十条记录） |

| 数据分批次到达（网络流、WebSocket） | 数据一次性全部就绪 |

| 需要实时反馈给用户（AI 打字、进度条） | 用户可以接受等待整体结果 |

| 需要链式处理（A → B → C 层层转换） | 只有一层简单的数据处理 |

| 内存受限环境（浏览器、嵌入式） | 内存充足，直接操作数组更简单 |

---

## 7. 不用的替代方案及对比

### 7.1 替代方案 1：全部攒到数组里

```javascript
// ❌ 不用 generator

async function getData() {
	const results = [];

	for (let i = 0; i < 1000000; i++) {
		results.push(await fetchItem(i)); // 一个个请求，全部攒到数组
	}

	return results; // 等全部攒完才返回
}

// 调用方必须等全部完成

const allData = await getData();

console.log(allData.length); // 1000000
```

**问题**：

- 内存 O(n)，100 万条数据全部在内存里

- 响应延迟 = 全部请求完成的总时间

- 不能边取边处理

### 7.2 替代方案 2：回调函数

```javascript
// ❌ 不用 generator

async function processData(callback) {
	for (let i = 0; i < 1000000; i++) {
		const item = await fetchItem(i);

		callback(item); // 每拿到一条就回调一次
	}
}

// 调用方

processData((item) => {
	console.log(item);
});
```

**问题**：

- 控制流反转——调用方不能控制"暂停"、"停止"

- 多个处理步骤嵌套时，容易陷入"回调地狱"

- 没有标准的错误传播机制

### 7.3 替代方案 3：事件发射器（EventEmitter）

```javascript
// ❌ 不用 generator

const EventEmitter = require("events");

class DataFetcher extends EventEmitter {
	async fetch() {
		for (let i = 0; i < 1000000; i++) {
			const item = await fetchItem(i);

			this.emit("data", item); // 每拿到一条就发事件
		}

		this.emit("end");
	}
}

const fetcher = new DataFetcher();

fetcher.on("data", (item) => console.log(item));

fetcher.on("end", () => console.log("完成"));

await fetcher.fetch();
```

**问题**：

- 需要手动管理事件监听、取消监听

- 多个事件源交织时，调试困难

- 没有背压——如果消费者慢，事件会堆积

### 7.4 四种方式对比

| 维度 | Generator 链式 | 数组攒齐 | 回调函数 | 事件发射器 |

|------|---------------|---------|---------|-----------|

| 内存占用 | O(1) | O(n) | O(1) | O(1) |

| 实时性 | ✅ 边产边消 | ❌ 等全部完成 | ✅ 边产边消 | ✅ 边产边消 |

| 代码可读性 | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ |

| 控制能力 | 可暂停/终止 | 不能 | 不能 | 可取消监听 |

| 错误处理 | try/catch 标准 | try/catch 标准 | 容易丢失 | 需 error 事件 |

| 背压支持 | ✅ 天然支持 | ❌ 不支持 | ❌ 不支持 | ❌ 不支持 |

| 调试难度 | ⭐⭐（较难） | ⭐⭐⭐⭐（简单） | ⭐⭐⭐（中等） | ⭐⭐（较难） |

| 适合场景 | 大/流式数据 | 小数据 | 简单异步回调 | 复杂事件驱动 |

### 7.5 用数组替代的具体影响

拿你的 AI 流式场景举例：

```typescript

// ❌ 不用 generator，不用 yield

async invoke(messages) {

const result = await this.client.chat.completions.create({

model: this.model,

messages,

stream: true, // 还是流式请求

});



let fullText = "";

for await (const event of result) {

fullText += event.choices[0]?.delta.content ?? "";

}

return fullText; // 等全部攒完才返回

}

```

**后果**：

1. **用户体验差**：调用方必须等 LLM 生成完整回复才能展示，用户盯着空白页面等 5-10 秒

2. **无法做实时效果**：不能实现"打字机"效果的逐字展示

3. **内存仍然 O(n)**：虽然请求是流式的，但返回前全部攒在 `fullText` 里

4. **失去了链式可能性**：如果你想在中间层做实时过滤、格式转换、敏感词检测，需要等全部完成才能做

---

## 总结

```

Generator（function* + yield）

↓ 基础：多次返回值，暂停/恢复执行

Async Generator（async function* + yield + await）

↓ 升级：可以异步等待，适合网络/文件等场景

链式消费（A generator → B generator → C consumer）

↓ 组合：像管道一样串联，层与层之间 yield 透传

```

**一句话总结**：

> Async Generator 链式消费 = **异步流水线**，数据从源头到消费者逐层实时透传，内存友好、响应及时，适合处理"源源不断、分批到达"的数据。

如果你主要写前端 UI，这个模式确实不常用。但当你开始写 BFF、后端服务、或 AI Agent 框架时，它就会成为你工具箱里的常客。
Ï