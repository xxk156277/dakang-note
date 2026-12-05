
# M3 · 把流接到 SSE，让浏览器看到打字机

## 这一关你解锁的能力

> `curl -N` 调你的 `/api/chat` 时，能看到一帧帧 `event: agent\ndata: {...}\n\n` 像水流一样滚下来。

后面 M5 接 React 后，**这个流就是浏览器里的打字机效果**。

## 思考题（先答再看下文）

1. 为什么**不直接把 DeepSeek 的 SSE 帧原样透传**给前端？
2. SSE 心跳为什么要 15 秒一次？1 秒不行吗？
3. 前端 fetch 一个 SSE 接口，怎么知道流"真正结束"了？

---

# 一、关键决策：自己定义事件协议，不透传 DeepSeek

DeepSeek 给我们的是这种帧：

```
data: {"choices":[{"delta":{"content":"你"}}]}
```

我们要给前端的是这种：

```
event: agent
data: {"type":"text_delta","delta":"你"}
```

**3 个理由必须重新设计**：

1. **前端不该知道你用的是 DeepSeek 还是 OpenAI** —— 明天换 Kimi、换本地 ollama，前端代码不动；
2. **OpenAI delta 结构暴露太多细节**（choices[0].delta.content 这种深嵌套），前端写起来啰嗦还易错；
3. **业务事件 ≠ 协议事件** —— `[DONE]` 只代表"DeepSeek 这次响应结束"，但 M6 加工具循环后，**一次用户提问可能让模型说话好几轮**。我们要的是"agent 全部完成"，比 DONE 更高层。

我们这次用 5 种事件，定义在 `apps/server/types.ts` 里：

```ts
// apps/server/types.ts
export type AgentEvent =
  | { type: 'text_delta'; delta: string }
  | { type: 'text_end' }
  | { type: 'turn_end'; usage?: { input?: number; output?: number } }
  | { type: 'agent_end' }
  | { type: 'error'; message: string };
```

> M6 接 tool 后会扩到 8 种（多 tool_start / tool_end / tool_call_start），结构是同一种"判别联合"。

---

# 二、SSE 响应头的 4 个必修项

```ts
res.writeHead(200, {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  'Connection': 'keep-alive',
  'X-Accel-Buffering': 'no',
  ...corsHeaders(),
});
res.write(': ok\n\n');
```

| 头 | 干什么 | 不写会怎样 |
| --- | --- | --- |
| `Content-Type: text/event-stream` | 告诉浏览器这是 SSE，开 EventStream 解析 | 浏览器当成普通 HTTP，白屏 |
| `Cache-Control: no-cache` | 别让任何代理 / 浏览器缓存这个流 | curl 偶尔看到错乱、CDN 直接当静态文件缓住 |
| `Connection: keep-alive` | 长连接 | 服务器某些场景会主动关闭 |
| `X-Accel-Buffering: no` | 关 **Nginx 缓冲**（M10 部署关键） | Nginx 会攒满 8KB 才一次性给浏览器，打字机效果完全消失 |

**`': ok\n\n'` 首帧空注释**：让前端立刻收到 200 OK header（`writeHead` 之后是没真正 flush 的），明确告诉前端"连接建立成功了"。

> SSE 协议规定：以 `:` 开头的行是注释，前端会忽略，**只用来 keep-alive 或调试**。

---

# 三、心跳：为什么 15 秒

反向代理（Nginx / 云厂商 LB）默认空闲超时 60 秒。**60 秒没数据流过 → 直接 RST 断你**。

15 秒发一次 `: ping\n\n`：

- 远小于 60 秒，留够裕量；
- 不会浪费太多带宽（一次几十字节）；
- 1 秒太频繁，对长对话毫无意义。

---

# 四、给你 M3 的完整骨架

把下面这段加进 `apps/server/index.ts`，**位置在 `/api/ask` 之后、404 兜底之前**。

先在文件顶部 import 类型：

```ts
import type { AgentEvent } from './types.js';
import { deepseekStream } from './deepseek.js';
```

然后路由本身：

```ts
// /api/chat —— SSE 流式聊天
if (req.method === 'POST' && url.pathname === '/api/chat') {
  // 1. 读 body
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const body = (() => {
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    return raw ? JSON.parse(raw) : {};
  })();
  const prompt = String(body.prompt ?? '').trim();
  if (!prompt) {
    res.writeHead(400, { 'Content-Type': 'application/json', ...corsHeaders() });
    res.end(JSON.stringify({ error: 'prompt 不能为空' }));
    return;
  }

  // 2. 写 SSE 响应头 + 首帧空注释
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
    ...corsHeaders(),
  });
  res.write(': ok\n\n');

  // 3. 工具函数：发一个 SSE 帧
  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  const sendAgent = (e: AgentEvent) => send('agent', e);

  // 4. 心跳
  const heartbeat = setInterval(() => {
    try { res.write(': ping\n\n'); } catch { /* 流已关 */ }
  }, 15_000);

  // 5. 跑模型 + 转发事件
  try {
    for await (const delta of deepseekStream([
      { role: 'system', content: '你是一个简洁的助手。' },
      { role: 'user', content: prompt },
    ])) {
      sendAgent({ type: 'text_delta', delta });
    }
    sendAgent({ type: 'text_end' });
    sendAgent({ type: 'agent_end' });
    send('done', { ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    sendAgent({ type: 'error', message });
    send('error', { message });
  } finally {
    clearInterval(heartbeat);
    res.end();
  }
  return;
}
```

**3 件清理工作顺手做**：

1. 删掉 M2 Step 2 留下的"临时调试代码"（`for await delta of deepseekStream` 那段）；
2. 把读 body 的逻辑抽成 `readJsonBody` 工具函数（上一节我提过，**用上**）；
3. `apps/server/types.ts` 文件先建好，后面 M5/M6 都会扩。

---

# 五、自检（用 `curl -N` 看流）

```bash
curl -N -X POST http://127.0.0.1:5454/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"用一句话介绍 SSE 协议"}'
```

**`-N` 是必加的**，意思是"no-buffer，立刻输出"。少了这个 curl 会攒着不打印，你以为没流。

期望看到：

```
: ok

event: agent
data: {"type":"text_delta","delta":"S"}

event: agent
data: {"type":"text_delta","delta":"S"}

event: agent
data: {"type":"text_delta","delta":"E"}

... (一段段往下滚)

event: agent
data: {"type":"text_end"}

event: agent
data: {"type":"agent_end"}

event: done
data: {"ok":true}
```

**3 个判断你做对了**：

1. 帧之间**不是一次性出现**，是流的（你能肉眼看到打字机感）；
2. 每帧之间有空行（`\n\n` 渲染成空行）；
3. 最后两帧是 `agent_end` + `done`，调用方知道可以收摊了。

---

# 六、错误注入测试（**强烈建议做一次**）

把你 `.env` 里的 `DEEPSEEK_API_KEY` 改成 `sk-WRONG_KEY`（故意改错），重启 server，再 curl 一次。

期望看到：

```
: ok

event: agent
data: {"type":"error","message":"DeepSeek 401: ..."}

event: error
data: {"message":"DeepSeek 401: ..."}
```

确认错误**能正确以 SSE 帧的形式吐出来**，而不是连接突然断掉、curl 一脸懵。改完记得把 key 改回正确值。

---

# 七、完成后贴回这 3 样

1. 正常 curl 的**前 5 帧**（看到打字机即可）；
2. 错误注入的输出（确认错误帧能吐出来）；
3. **思考题答案 3 选 1**：你怎么理解"不透传 DeepSeek 协议"这件事？随便说一两句。

跑通就进 **M4 · 会话管理（多会话 + 历史）**，那一关后你会用上 sessionId 这个核心概念。

# 关于协议解耦

你的回答说"前后端协议解耦、可换模型" — 对，但**最大的红利 M6 才会爆发**。看这个对比：

**透传 OpenAI 协议**的话，前端要这样写：

```tsx
// 前端要在 chunk.choices[0].delta.tool_calls?.[0]?.function?.name 等等
// 一层层解析 OpenAI 嵌套结构，还要自己拼接流式 tool_call.arguments
```

**重新设计协议**后，前端只要：

```tsx
switch (evt.type) {
  case 'tool_start': showToolCard(evt.toolName);
  case 'tool_args_delta': updateCardArgs(evt.partialArgs);
  case 'tool_end': finishCard(evt.resultText);
}
```

> 后端把 OpenAI 那种"流式拼参数 JSON"的恶心活全干完，**前端拿到的永远是清晰的、业务化的事件**。这才是协议层最值钱的地方。
