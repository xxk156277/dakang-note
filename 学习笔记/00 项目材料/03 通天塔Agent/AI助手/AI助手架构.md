### 定义

是一个嵌入通天塔页面编辑器的**前端AI助手组件库**；它主要负责聊天交互、流式消息处理、Agent工具调度和AI业务组件；而真正的页面编辑能力、业务接口和AI后台服务由宿主**通天塔编辑页**提供和**babel-mcp**服务提供。
### 技术栈

AI助手是 基于React16、Typescript和Vite构建的前端AI组件库；使用Zustand管理状态；通过SSE和Socket.IO处理AI流式通信；

SSE - @microsoft/fetch-event-source
socket - Socket.IO

#### 为什么使用React16
项目使用 React 16 主要是为了兼容通天塔宿主。因为项目作为组件库发布，构建时将 React 和 ReactDOM external 掉，运行时直接复用宿主的 React。保持版本一致可以避免多 React 实例、Hooks 和 Context 失效等问题。React 16.14 已经支持 Hooks，能够满足当前业务，因此在宿主没有整体升级前，继续使用 React 16 是一种稳定性优先的工程选择。

#### @microsoft/fetch-event-source
| 对比维度        | 原生 `EventSource`          | `@microsoft/fetch-event-source` |
| ----------- | ------------------------- | ------------------------------- |
| **HTTP 方法** | ❌ 仅 GET                   | ✅ 支持 POST，可携带请求体                |
| **自定义请求头**  | ❌ 不支持                     | ✅ 支持任意 Header（如 Auth Token）     |
| **跨域凭证**    | ❌ 不支持 withCredentials     | ✅ 完整 fetch 配置支持                 |
| **读取响应状态**  | ❌ 只能监听 error，无法区分 401/500 | ✅ 可拿到 HTTP 状态码和响应头，精确处理         |
| **自动重连**    | ✅ 内置（不可控）                 | ✅ 可控重连策略（延迟、次数）                 |
| **中止请求**    | 只能 `close()`，无法优雅取消       | ✅ 通过 `AbortController` 精准取消     |
| **在线/离线恢复** | ❌ 无                       | ✅ 可结合 `openWhenHidden` 等控制      |

### 使用模型
文字：kimi、deepseek
图片: GPT、即梦、banana

### 流程设计 - 产品角度
![[AI原生 - 产品流程图.canvas]]



