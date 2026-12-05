

## 一、项目概述（电梯演讲）

`Babel Agent` 是我基于开源 SDK [`@mariozechner/pi-coding-agent`](https://www.npmjs.com/package/@mariozechner/pi-coding-agent) 构建的**多会话 AI 编码代理 / Agent 平台**，对接京东内部的 **JoyBuilder** 模型服务（兼容 OpenAI Chat Completions 协议），并落地了**端到端的「城市漫游计划封面」生成业务**作为典型场景。

整体采用 **monorepo + 前后端分离** 架构，可独立部署到京东云 **JDOS** 容器平台。一句话定位：**"让模型像工程师一样在沙箱里写文件、跑命令、调用工具，并把全过程实时流式呈现给前端用户"**。

---

## 二、技术栈

| 层 | 技术 |
| --- | --- |
| Monorepo | npm workspaces (`apps/*`) |
| 后端 | Node.js (>=20.6.0) 原生 `http` + SSE、TypeScript、`tsx watch`、`@mariozechner/pi-coding-agent`、`@anthropic-ai/sandbox-runtime`、`@sinclair/typebox` |
| 前端 | React 18 + Vite 5 + TypeScript + Tailwind CSS、`react-markdown` + `remark-gfm` + `rehype-highlight` |
| 模型 | JoyBuilder（Kimi-K2.5、Qwen3.5、GLM-4.6V、Doubao、Gemini-2.5 等 11 个模型），`Gemini-3-Pro-Image-Preview` 用于生图 |
| 沙箱 | macOS `sandbox-exec` / Linux `bubblewrap`（生产环境），目录级写隔离 + 域名白名单网络放行 |
| 部署 | Dockerfile（Ubuntu 22.04 + NodeSource）+ JDOS 规范的 `start.sh / stop.sh`，前端构建 `dist/` 静态托管，后端独立服务 |

---

## 三、目录结构

```
babel-agent/
├── apps/
│   ├── server/                       # 独立后端（HTTP + SSE）
│   │   ├── src/
│   │   │   ├── index.ts              # 进程入口 + 全局未捕获异常兜底
│   │   │   ├── server.ts             # 路由 / SSE / CORS / 文件预览 / 业务接口
│   │   │   ├── agent-manager.ts      # 多会话 AgentSession 管理 + 事件序列化
│   │   │   ├── joybuilder.ts         # 自定义 Provider（OpenAI 协议复用）
│   │   │   ├── extensions/           # bash / read 会话级沙箱插件
│   │   │   └── tools/gen-image-tool.ts  # 自定义 gen_image 工具
│   │   ├── .agents/skills/           # gen-city-cover / review-city-cover 等 SKILL
│   │   ├── bin/{start,stop}.sh       # JDOS 启动/停止脚本
│   │   └── Dockerfile                # 京东 JDOS 部署镜像
│   └── web/                          # 独立前端（React + Vite）
│       └── src/
│           ├── App.tsx, main.tsx
│           ├── api/client.ts         # REST + SSE 客户端
│           ├── hooks/useChat.ts      # 会话状态机
│           └── components/           # Sidebar / ChatPanel / Composer / Message / FileDrawer 等
├── third-party-docs/                 # pi-mono / joy-builder / jdos 三方文档参考
└── package.json                      # 根 workspace
```

---

## 四、核心模块与亮点

### 1. 多会话 Agent 管理 —— `AgentManager`

`apps/server/src/agent-manager.ts` 是后端核心。每次 `POST /api/sessions`：
1. 在 `apps/server/sessionWorkspace/<uuid>` 下新建独立工作目录；
2. 用 `DefaultResourceLoader` 注入会话级 `bash`、`read` 沙箱扩展；
3. 通过 `createAgentSession` 拉起一个 `AgentSession`（`SessionManager.inMemory()`，无持久化），并把内建 `bashTool / readTool` 列入 `initialActiveToolNames`，让同名沙箱插件覆盖之；
4. 注入自定义 `gen_image` 工具。

模型事件通过 `entry.session.subscribe()` 订阅，再由 `serializeEvent()` 压缩成 8 类小巧事件（`text_delta` / `thinking_*` / `tool_call_start` / `tool_args_delta` / `tool_start` / `tool_end` / `turn_end` / `agent_end` / `error`）下发，**前端只关心一份精简协议**。

### 2. 自定义 Provider —— JoyBuilder

`joybuilder.ts` 利用 JoyBuilder 与 OpenAI Chat Completions 协议兼容的特性，**只用 30 行配置**就把 11 个京东侧模型挂接到 pi 框架：

```33:43:apps/server/src/joybuilder.ts
export const JOYBUILDER_API_KEY_ENV = "JOYBUILDER_API_KEY";

export const JOYBUILDER_MODELS: ProviderModelConfig[] = [
	{
		id: "Qwen3-VL-8B-instruct",
		name: "Qwen3-VL-8B-instruct",
		reasoning: false,
		input: ["text", "image"],
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		contextWindow: 128_000,
		maxTokens: 8_192,
	},
```

支持三档 `BaseURL`：`internal`（容器内网）/ `public`（公网）/ `vpc`，环境变量 `JOYBUILDER_BASE_URL` 覆盖。同一份模块还导出了 pi CLI 扩展函数，可直接放在 `~/.pi/agent/extensions/` 让 CLI 也复用。

### 3. 双层 Bash / Read 沙箱

这是项目里**最看重安全边界**的部分（`apps/server/src/extensions/`）：

- **OS 级**：`@anthropic-ai/sandbox-runtime` 在 macOS 用 `sandbox-exec`、Linux 用 `bubblewrap` 实现真正的进程级隔离；
- **会话级 `customConfig`**：`createSandboxedBashOperations()` 在每次 `bash exec` 调用时，把 `allowWrite` 强制收紧到 `[currentSessionWorkspace, ...]`、把 `denyRead` 加上 `SESSION_WORKSPACE_ROOT`（防止跨会话读兄弟目录）、再把 `currentWorkspace` + skill 资源根（`apps/server/.agents`）通过 `allowRead` 重新放行。

读端 `read-sandbox.ts` 同样用 `realpath` 解析符号链接、做 `relative` 越界判断，从根本上防 `..` 与 symlink 绕过。

```220:255:apps/server/src/extensions/bash-sandbox.ts
export function createSandboxedBashOperations(
	sessionWorkspace: string,
	options: SandboxedBashOptions = {},
): BashOperations {
	const workspaceAbs = resolve(sessionWorkspace);
	const sessionDenyRead = Array.from(
		new Set([
			...(mergedFilesystemConfig?.denyRead ?? []),
			...(options.extraDenyRead ?? []),
		]),
	);
```

### 4. 自定义工具 `gen_image`

`apps/server/src/tools/gen-image-tool.ts` 用 `defineTool` + TypeBox 暴露给模型。
- 通过 JDCloud Gemini API 出图，参数含 `aspect_ratio`、`prompt`、可选 `reference_images`、`count`（默认 3 张并发，相互间隔 2s）；
- 落盘到 `${cwd}/.cache/gen-image/<uuid>.png`，**只把相对路径返回给模型**，避免泄漏宿主机绝对路径，并与前端 `/api/sessions/:id/files?path=...` 接口约定打通；
- 支持图生图：相对路径在 `buildImagePart()` 中按 cwd 自动解析回绝对路径再 base64 化，链路自洽。

### 5. SKILL 工程：「城市漫游计划」端到端业务

`apps/server/.agents/skills/` 下三个 SKILL 形成**生成 → 审查 → 重试**闭环：

- `gen-city-cover/SKILL.md`（约 150 行）—— 极其细致的"金样规范"：标题区 9 个元素、地图路线**线性链拓扑硬规则**、每个地名必须配手绘小插画、严格禁止 IP 角色等；
- `review-city-cover/SKILL.md` —— 14 项验收清单 + 迭代优化指引（"灰连接条变细线"、"站牌分层错"、"主标题重复"等典型偏差的可粘贴补强句）；
- `gen-food-city-poster/SKILL.md` —— 同类的美食海报样式。

并配套的"封面 / 标题"参考图（广州、昆明、三亚、标题模板）作为 reference image，会话内 read 沙箱通过 `extraAllowRead` 显式放行 `apps/server/.agents` 让模型可以读到。

业务接口 `POST /api/gen-city-cover` 是**一次性同步出封面**的简化入口：
1. 自动 `createSession`；
2. 拼出"必须以特定 XML 锚点输出图片相对路径"的 prompt 模板；
3. 累积所有 `text_delta`，在 `agent_end` 后用 `extractCityCoverImages()` 解析 `<<<CITY_COVER_RESULT>>> ... <<<END_CITY_COVER_RESULT>>>` 锚点（容错 fallback 到任意 `<city-cover>`）；
4. 校验图片真实存在于 workspace 子树后，把"相对路径 + 预览 URL"整体返回。

> 这个设计典型地体现了 **"用强约束 prompt + 服务端兜底解析"** 应对模型输出不稳定的工程化思路。

### 6. 后端 HTTP/SSE 路由层 —— `server.ts`

完全用 **Node 原生 `http`**，无任何 Web 框架。亮点：

- **流式 SSE**：`POST /api/sessions/:id/chat`，写完 `: ok\n\n` 首帧后启动 15s 心跳 ping，`event: agent / done / error` 三类事件；
- **健康检查**多路径覆盖（`/health` / `/healthz` / `/api/health`）以适配不同 LB / K8s probe；
- **CORS 智能放行**：除环境变量外，自动允许 `*babel-agent*.jd.com` 主机（用 `URL().hostname` 而非字符串匹配，防伪造 Origin）；
- **文件预览**：`/api/sessions/:id/files?path=...` 经过严格的 `path.relative` + `isAbsolute` 校验，不在子树内一律 403；图片以 `Content-Type` 流式回送，生成的图片可在 Markdown 中以相对路径直接 `<img src>`；
- **目录树**：`/api/sessions/:id/tree` 懒加载，支持符号链接探测；
- **可观测性**：每个请求落 `[api] <- reqId method path origin ua` + `[api] -> reqId status closed dur` 两行日志；`turn_end` 上的 `errorMessage / stopReason="error"` 会被显式翻译成前端能直接消费的 `error` 事件，避免"模型空白回复一脸懵"的排查困境。

### 7. 前端：流式渲染 + 上下文用量 + 文件抽屉

- **`useChat` hook**（`apps/web/src/hooks/useChat.ts`）是整个状态机：
  - 用 `Map<sessionId, ChatSession>` 多会话缓存；
  - 用 `parts: MessagePart[]` 维护一条 assistant 消息的所有"片段"（text / thinking / tool / usage / error）；
  - `tool_call_start → tool_args_delta → tool_start → tool_end` 四阶段的 `toolIdxByCallId` 对应 + **React StrictMode 兼容的幂等判断**（必须看 parts 实际内容，不能只看 ctx，防止双执行被吞）；
- **Composer 斜杠命令**：用户输入 `/` 自动从 `GET /api/sessions/:id/skills` 拉取的列表里联想 `gen-city-cover` 等 SKILL，支持 `↑↓` 选中、`Tab/Enter` 插入为 `/skill:<name> `；
- **`gen_image` 工具特化卡片**：参数流式写入阶段就把 `prompt / aspect_ratio / count` 实时展示，生图完成后自动按行解析图片路径，渲染缩略图 + 点击预览模态框 + 下载；
- **Markdown 本地资源重写**：模型输出里的相对路径（如 `.cache/gen-image/xxx.png`）自动改写到后端 `/api/sessions/:id/files`，无缝预览；
- **`ContextUsage`**：用最近一次 `turn_end.usage.input` / `model.contextWindow` 计算占用率，按 60/85% 分档渲染 accent / warning / danger 进度条。

### 8. 部署

- **后端**：`apps/server/Dockerfile` 严格遵循 JDOS 规范——`/home/export/App` 放制品（`/export` 是运行时挂载根）；ENTRYPOINT 含 `sshd / crond / hufu` 监控代理 + 末尾两次 `sleep 9999999d` 规避 bash 4.4+ 僵尸进程；安装 `ripgrep / bubblewrap / socat` 满足沙箱依赖；用 `setcap cap_net_bind_service=+ep` 给 node 加权限，`admin` 非 root 用户也能监听 80。
- **前端**：纯静态资源，`VITE_API_BASE_URL` 注入后端域名，可托管在 Vercel/Nginx/CDN；同域部署留空走相对 `/api` 即可。

---

## 五、我在项目中解决的几个值得讲的问题

1. **"沙箱自己把自己挡住了"**：会话 workspace 加进 `denyRead`（保护跨会话）后，自身工作目录也会读不到。解决：先把 workspace 显式放进 `allowRead`，再走"deny 后 allow 优先"语义。
2. **"模型生图后 URL 不稳定"**：模型可能给出绝对路径、相对路径甚至误带 `xxx.png` 占位符。解决：工具层只返回相对路径 + 服务端 `filterExistingRelativeImages()` 双校验 + 前端 `toWorkspaceRelative()` 兜底剥离。
3. **"SSE 静默失败"**：JoyBuilder 报 401 / baseUrl 不通时，pi 只把错误挂在 `turn_end.errorMessage`，前端只看到空回复。解决：服务端在 `turn_end` 时主动嗅探 `errorMessage / stopReason="error"`，重发一条 `error` 事件给前端。
4. **"React StrictMode 双执行下工具卡片重复"**：`tool_call_start` 的 reducer 在 StrictMode 会被调用两次，单纯靠 `Map` 副作用判断"已存在"会漏 push。解决：用 `parts` 实际内容做幂等键。
5. **"长耗时生图被默认超时打断"**：`/api/gen-city-cover` 通常 60–600s。解决：`res.setTimeout(0)` + `socket.setTimeout(0)`，并配 15s SSE 心跳防代理断流。

---

## 六、可能被追问的延展点

- 如何把 `SessionManager.inMemory()` 切换为持久化存储（pi 提供 `fork() / branch()` 会话树）；
- 如何接入更多 Provider（Anthropic / 自研 OpenAI 兼容服务）；
- 如何把 `gen_image` 由"工具直调"再改回"SKILL + bash 跑脚本"以便编辑 prompt 时更灵活；
- 多用户场景下 `AgentManager.sessions` 内存膨胀的清理策略（目前是手动 `DELETE /api/sessions/:id`）；
- 前端如果换成同域 SSR 部署，`CORS_ORIGIN` 与 `VITE_API_BASE_URL` 的简化方案。

如果面试官想深入哪一块，我可以接着展开它的实现细节、踩过的坑或后续优化方向。