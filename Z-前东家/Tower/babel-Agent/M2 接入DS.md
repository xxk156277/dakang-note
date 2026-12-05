# M2 · 接 DeepSeek（AI 第一次进场）

## ⚠️ 进 M2 之前先解决一个隐患

你的根 `package.json` 里 server 脚本是：

```json
"server": "tsx watch  apps/server/index.ts"
```

**没有 `--env-file`**，意味着 `.env` 不会自动加载，等会儿读 `process.env.DEEPSEEK_API_KEY` 会拿到 `undefined`。改成：

```json
"server": "tsx watch --env-file=.env apps/server/index.ts"
```

> Node 20.6+ 自带 `--env-file`，不用 `dotenv` 包。`.env` 路径相对于 npm 启动时的 cwd（也就是仓库根）。

`.env` 加一行（你已有这个文件）：

```
DEEPSEEK_API_KEY=sk-你的真实key
```

---

## 思路：分两步走

| 步骤 | 干什么 | 收获 |
| --- | --- | --- |
| Step 1 · 非流式 | `fetch` 一次 → 等完整响应 → 拿 content | 打通鉴权、请求结构 |
| Step 2 · 流式 | `stream: true` → 解析 SSE 帧 → `yield delta` | 学半包处理、generator |

第二步是关键，**面试官最常问的「流式怎么做」就是它**。

---

## Step 1 · 非流式

新建 `apps/server/deepseek.ts`：

```ts
// apps/server/deepseek.ts
const BASE_URL = 'https://api.deepseek.com/v1';

export interface DSMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
  tool_calls?: any[];
}

export async function deepseekChat(messages: DSMessage[]): Promise<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      stream: false,
      temperature: 0,
    }),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}: ${await res.text()}`);
  const data: any = await res.json();
  return data.choices[0].message.content;
}
```

在 `apps/server/index.ts` 顶部加 import，并在 `createServer` 回调里加路由（**注意把回调改成 `async`**）：

```ts
// 顶部
import { deepseekChat, type DSMessage } from './deepseek.js';

// createServer 改成 async
const server = http.createServer(async (req, res) => {
  // ... 之前的 OPTIONS / health / 404 之前 ...

  // 新增 /api/ask
  if (req.method === 'POST' && url.pathname === '/api/ask') {
    try {
      // 1. 读取请求体
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      const raw = Buffer.concat(chunks).toString('utf8');
      const body = raw ? JSON.parse(raw) : {};
      const prompt = String(body.prompt ?? '').trim();
      if (!prompt) {
        res.writeHead(400, { 'Content-Type': 'application/json', ...corsHeaders() });
        res.end(JSON.stringify({ error: 'prompt 不能为空' }));
        return;
      }

      // 2. 调用模型
      const reply = await deepseekChat([
        { role: 'system', content: '你是一个简洁的助手，回答尽量短。' },
        { role: 'user', content: prompt },
      ]);

      res.writeHead(200, { 'Content-Type': 'application/json', ...corsHeaders() });
      res.end(JSON.stringify({ reply }));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json', ...corsHeaders() });
      res.end(JSON.stringify({ error: String(err) }));
    }
    return;
  }

  // ... 之前的 404 ...
});
```

**注意把"404 兜底"那段放在所有路由判断的最后**——404 是 catch-all，必须最后。

### Step 1 自检

```bash
curl -X POST http://127.0.0.1:5454/api/ask \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"用一句话介绍 SSE"}'
```

看到 `{"reply":"..."}` 即过关。

---

## Step 2 · 流式（这一关是 M2 真正的精髓）

在 `deepseek.ts` 末尾加一个 generator：

```ts
/**
 * 流式调用 DeepSeek，逐段 yield 文本增量。
 * 调用方用 `for await (const delta of deepseekStream(...))` 消费。
 */
export async function* deepseekStream(messages: DSMessage[]): AsyncGenerator<string> {
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      stream: true,
      temperature: 0,
    }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`DeepSeek ${res.status}: ${await res.text()}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });

    // 关键：按 \n\n 切完整帧；不完整的留在 buf 等下一轮
    let idx: number;
    while ((idx = buf.indexOf('\n\n')) !== -1) {
      const frame = buf.slice(0, idx);
      buf = buf.slice(idx + 2);

      // 一帧形如 "data: {...}" 或 "data: [DONE]"
      const line = frame.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') return;

      try {
        const json = JSON.parse(payload);
        const delta: string | undefined = json.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // 个别帧解析失败不影响后续，跳过
      }
    }
  }
}
```

### 这段代码 4 个最容易卡的点

| 点 | 解释 |
| --- | --- |
| `async function*` | "异步生成器"。每次 `yield` 出一个值，调用方用 `for await` 拿 |
| `decoder.decode(value, { stream: true })` | 中文一个字 3 字节，可能正好被 chunk 切成两半。`stream: true` 让 decoder **保留半字节等下一次拼接**，不会乱码 |
| `buf` 半包处理 | TCP 不保证一次给你完整一帧。`indexOf('\n\n')` 找完整帧，**剩下留在 buf** —— 这是流式协议的通用模式，记下来 |
| `[DONE]` 是字符串字面量 | 不是 JSON，**不能 JSON.parse**，否则一定崩。 |

### Step 2 自检（先在终端验证，**不接路由**）

在 `index.ts` 末尾加一段临时调试代码，紧跟在 `process.once('SIGTERM', ...)` 之后：

```ts
// 临时调试，验证 deepseekStream，跑通后删掉
import { deepseekStream } from './deepseek.js';
(async () => {
  console.log('\n--- streaming test ---');
  for await (const delta of deepseekStream([
    { role: 'user', content: '从 1 数到 5，每个数字单独一行' },
  ])) {
    process.stdout.write(delta);
  }
  console.log('\n--- streaming done ---');
})();
```

启动 `npm run server`，应该看到**像打字机一样一段段冒出来**的数字 1-5。

> 如果是"沉默几秒后整段一次性出现"——说明 stream 没生效，常见原因是 `stream: true` 写漏了或 buf 切帧错了。

---

## 完成后贴回这 3 样

1. `curl /api/ask` 一次的响应（Step 1）；
2. 终端"流式打字机"的最后 5 行截图描述（看到的是不是真的一段段冒）（Step 2）；
3. **一句话**：上面 4 个易卡点里，你**实际上**在哪一个上卡过？或者都顺利？


# 流式调用+半包处理详解

##  一、先看 res.body 实际给你的是什么样的"裸字节"

你给 DeepSeek 发 `{ prompt: "用一句话说你好" }`，它的流式响应**真实**长这样（我做了简化，去掉一些长字段方便看）：

```
data: {"choices":[{"index":0,"delta":{"role":"assistant","content":""}}]}

data: {"choices":[{"index":0,"delta":{"content":"你"}}]}

data: {"choices":[{"index":0,"delta":{"content":"好"}}]}

data: {
	"choices":
		[
			{
				"index":0,
				"delta":{"content":"！"}
			}
		]
}

data: [DONE]

```

**3 个固定规则**（OpenAI 协议规范）：

1. 每帧以 `data: ` 开头（注意冒号后有个空格）；
2. 每帧之间用 **`\n\n`**（两个换行）分隔；
3. 流结尾发一帧特殊的 `data: [DONE]`，你看到它就该结束了。

`delta.content` 就是"这一段新增的文字"。把所有 delta 拼起来 = 完整回答。

---

## 二、可怕的真相：TCP 不保证给你完整一帧

Web 流式协议唯一难点就是：**你 `reader.read()` 一次拿到的 chunk，绝对不保证正好是一帧的边界**。

举一个**真实可能发生的场景**，假设三次 `reader.read()` 拿到这样的数据：

**Chunk 1**：

```
data: {"choices":[{"index":0,"delta":{"con
```

**Chunk 2**：

```
tent":"你"}}]}

data: {"choices":[{"index":0,"delta":{"content":"好"}}]}

da
```

**Chunk 3**：

```
ta: [DONE]

```

观察一下：

| Chunk | 现象 |
| --- | --- |
| 1 | JSON 在 `con` 处被腰斩 → 此刻**绝对不能 JSON.parse** |
| 2 | 包含 1 个完整帧 + 半个帧 + 半个 `data:` 字面量 → 必须**只处理完整的，剩下留着** |
| 3 | 把 Chunk 2 末尾的 `da` 拼上才能成 `data: [DONE]` |

**这就是为什么需要 `buf` 累积**。它不是为了好看，是因为**不这样会出 bug**。

---

##  三、3 个陌生 API 一次讲清

### API 1 · `res.body.getReader()`

`res.body` 是 **`ReadableStream<Uint8Array>`**（Web Streams 标准，浏览器和 Node 都有）。

`getReader()` 给你一把"水龙头开关"：

```ts
const reader = res.body.getReader();
const { done, value } = await reader.read();
// value: Uint8Array（一段字节）
// done:  boolean（流是否已结束；true 时 value 是 undefined）
```

调用一次 `reader.read()` = 等下一段字节进来。直到服务端关闭流，`done` 才变 true。

> 也可以用 `for await (const value of res.body)` —— 等价但失去 `cancel()` / `releaseLock()` 这种细控能力。

### API 2 · `new TextDecoder()` + `{ stream: true }`

`value` 是 `Uint8Array`（裸字节），不是字符串。要看懂内容必须先解码。

```ts
const decoder = new TextDecoder();        // 默认 utf-8
decoder.decode(new Uint8Array([0xe4, 0xbd, 0xa0]));  // → "你"
```

**`{ stream: true }` 是关键**。中文 "你" 在 UTF-8 下是 3 字节 `0xe4 0xbd 0xa0`。万一 chunk 边界把它切到了字节 2 和字节 3 之间：

- Chunk A：`[..., 0xe4, 0xbd]`（"你"的前 2 字节）
- Chunk B：`[0xa0, ...]`（"你"的最后 1 字节）

```ts
// 不加 stream:true（默认行为）
decoder.decode(chunkA);   // 末尾出 "?"（解码失败兜底字符）
decoder.decode(chunkB);   // 又出 "?"

// 加 stream:true
decoder.decode(chunkA, { stream: true });  // 输出 "..."（不输出 0xe4 0xbd 这半个字符）
decoder.decode(chunkB, { stream: true });  // 输出 "你..."（拼好了再吐）
```

**它的内部状态会记住"还有 1 字节没凑齐"，等下一次解码时合并**。这是 SSE / 流式协议处理中文的必修课。

### API 3 · `yield`（generator 语法）

函数定义里有 `function*`（或 `async function*`），里面写 `yield x`：

```ts
async function* counter() {
  yield 1;   // 暂停，吐出 1
  yield 2;   // 等调用方要下一个，吐出 2
}

for await (const n of counter()) console.log(n);   // 1, 2
```

**特点**：generator 是"暂停式函数"。调用方每来一次 `for await` 的迭代，generator 就向前跑一段，直到遇到下一个 `yield`。

在我们这里，每解析出一个 delta（如 "你"）就 `yield delta` → 调用方拿到 → **立刻推给前端**。这是打字机效果的根。

---

## 四、终极演练：一行行看 `buf` 在 3 个 Chunk 来时怎么演变

我把上面那个"被腰斩的 chunk 序列"喂给我们的解析循环，**一步步推 buf 的状态**给你看。

### 初始状态

```
buf = ''
```

### ▶ Chunk 1 进来：`data: {"choices":[{"index":0,"delta":{"con`

**外层循环 1**：

```ts
buf += decoder.decode(value, { stream: true });
// buf = 'data: {"choices":[{"index":0,"delta":{"con'
```

**内层 while**：

```ts
buf.indexOf('\n\n')  // → -1，没找到
```

→ 跳出内层 while，等下一次 reader.read()。

### ▶ Chunk 2 进来：`tent":"你"}}]}\n\ndata: {"choices":[{"index":0,"delta":{"content":"好"}}]}\n\nda`

**外层循环 2**：

```ts
buf = 'data: {"choices":[{"index":0,"delta":{"content":"你"}}]}\n\ndata: {"choices":[{"index":0,"delta":{"content":"好"}}]}\n\nda'
```

**内层 while 第 1 轮**：

```ts
idx = buf.indexOf('\n\n')   // → 找到了，假设位置 53
frame = buf.slice(0, 53)
       = 'data: {"choices":[{"index":0,"delta":{"content":"你"}}]}'
buf   = buf.slice(55)  // +2 跳过那两个 \n
       = 'data: {"choices":[{"index":0,"delta":{"content":"好"}}]}\n\nda'

line = frame.trim()
line.startsWith('data:')  // ✓
payload = line.slice(5).trim()
        = '{"choices":[{"index":0,"delta":{"content":"你"}}]}'

payload === '[DONE]'  // ✗
const json = JSON.parse(payload)
const delta = json.choices?.[0]?.delta?.content   // → "你"
yield delta   // 🎉 第一段输出！
```

**内层 while 第 2 轮**（buf 现在是 `data: {...好...}\n\nda`）：

```ts
idx = buf.indexOf('\n\n')   // → 又找到了
frame = 'data: {"choices":[{"index":0,"delta":{"content":"好"}}]}'
buf   = 'da'   // ← 注意！这是半个 'data:'，必须留着！

payload = '{"choices":[{"index":0,"delta":{"content":"好"}}]}'
yield "好"   // 🎉 第二段输出
```

**内层 while 第 3 轮**：

```ts
buf = 'da'
buf.indexOf('\n\n')  // → -1
```

→ 跳出内层 while，**buf 里这个不完整的 `da` 被保留**。等下一次 reader.read()。

### ▶ Chunk 3 进来：`ta: [DONE]\n\n`

**外层循环 3**：

```ts
buf = 'data: [DONE]\n\n'   // 'da' + 'ta: [DONE]\n\n' 拼回完整
```

**内层 while 第 1 轮**：

```ts
idx = buf.indexOf('\n\n')   // → 找到
frame = 'data: [DONE]'
payload = '[DONE]'

payload === '[DONE]'  // ✓
return   // 🎉 generator 直接结束
```

generator return 了，调用方的 `for await` 自动结束。

---

## 五、`json.choices?.[0]?.delta?.content` —— 可选链

这一句 4 个 `?.` 做了 4 层兜底：

```ts
const delta = json.choices?.[0]?.delta?.content;
```

| 取值 | 防的是 |
| --- | --- |
| `json.choices?` | json 没有 `choices` 字段（错误响应） |
| `[0]?` | `choices` 是空数组 |
| `delta?` | 这一帧只有 `usage` 没有 `delta`（最后一帧偶尔这样） |
| `content` | `delta` 只有 `role` 没有 `content`（首帧就是这种） |

任何一层是 undefined，整体直接得到 undefined，**不报错**。

不加 `?.` 的写法（**别这么写**）：

```ts
const delta = json.choices[0].delta.content;  // 任何一层缺失：TypeError
```

ES2020 的语法糖，**Node 和现代浏览器全支持**，放心用。

---

## 六、`catch {}` 空捕获 —— 为什么"吞掉错误"是合理的

```ts
try {
  const json = JSON.parse(payload);
  ...
} catch {
  // 个别帧解析失败不影响后续，跳过
}
```

DeepSeek 偶尔会插入"心跳帧"、"奇怪格式帧"，**单帧解析失败不应该把整个流断掉**。比如某一帧是 `data: {"choices":[]}`，对应 delta 是 undefined，但 JSON 是合法的；又或者某帧根本不是 JSON。容忍即可。

> ⚠️ 但**生产代码应该至少打日志**，否则线上排错痛苦：
>
> ```ts
> } catch (err) {
>   console.warn('[deepseek] 帧解析失败:', payload.slice(0, 80));
> }
> ```

---

## 七、把这一节内化的 5 个 take-away

1. **流式协议第一定律**：TCP chunk 边界 ≠ 协议帧边界，所以**永远要 buf 累积 + 切完整帧**。
2. **`TextDecoder({ stream: true })`** = 让 decoder 记住跨 chunk 的半字节，防中文乱码。
3. **`reader.read()` + `done`** 是 Web Streams 的标准消费方式，比 `for await` 更可控。
4. **`async function* + yield`** 让"流入流出"代码长得像同步代码，是流式 API 设计的银弹。
5. **`?.` 是处理"模型响应字段未必齐全"的最佳武器**，永远比层层 `if` 简洁。

---

## 八、一个让你彻底懂的小练习（强烈建议做）

把下面这段调试代码贴到你的 `index.ts` 临时调用，**人工模拟 chunk**，看 buf 演变：

```ts
// 临时调试，跑完删掉
async function* fakeStream() {
  yield new TextEncoder().encode('data: {"choices":[{"delta":{"con');
  await new Promise(r => setTimeout(r, 500));
  yield new TextEncoder().encode('tent":"你"}}]}\n\ndata: {"choices":[{"delta":{"content":"好"}}]}\n\nda');
  await new Promise(r => setTimeout(r, 500));
  yield new TextEncoder().encode('ta: [DONE]\n\n');
}

(async () => {
  const decoder = new TextDecoder();
  let buf = '';
  for await (const value of fakeStream()) {
    buf += decoder.decode(value, { stream: true });
    console.log('--- 收到 chunk 后 buf =', JSON.stringify(buf));
    let idx: number;
    while ((idx = buf.indexOf('\n\n')) !== -1) {
      const frame = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      console.log('  解出 frame =', JSON.stringify(frame));
      console.log('  剩余 buf  =', JSON.stringify(buf));
      const line = frame.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') { console.log('  >>> DONE'); return; }
      const json = JSON.parse(payload);
      console.log('  >>> delta =', json.choices?.[0]?.delta?.content);
    }
  }
})();
```

**亲眼看一次终端打印的 buf 演变**，这一节你才算真懂了。然后再去做正式的 `deepseekStream`，会顺到飞起。

跑完这个小练习贴**最后 5-8 行打印输出**给我看。