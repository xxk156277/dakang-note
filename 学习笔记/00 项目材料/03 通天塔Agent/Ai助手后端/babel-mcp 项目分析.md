

这是一个面向 **Babel 页面搭建平台** 的 AI 助手后端，核心思路是：用 **FastAPI 提供对话 API**，用 **MCP（Model Context Protocol）** 把大模型的工具调用接到 Babel 业务能力上。

---

## 一、整体架构

项目采用 **Client / Server 双进程分离** 架构：

```mermaid
graph TB
    subgraph Frontend["前端 / 调用方"]
        UI[Babel 编辑器 / Web 客户端]
    end

    subgraph Client["Client 层 (main.py)"]
        API[FastAPI HTTP/SSE/Socket.IO]
        MW[中间件链]
        OBS[Observer 观察者]
        LG[LangGraph 状态机]
        CC[ChatClient 大模型客户端]
        MCP_C[McpChatClient MCP 客户端]
    end

    subgraph Server["Server 层 (babel_server.py)"]
        MCP_M[MCPManager / FastMCP]
        TOOLS[server/tools 工具集]
        BABEL_API[Babel 后端 API]
    end

    subgraph Infra["基础设施"]
        LLM[大模型网关 gpt-proxy / joyBuilder]
        JED[(MySQL JED)]
        JIM[(Redis JIMDB)]
        ES[(Elasticsearch)]
        DUCC[DUCC 配置中心]
        KAFKA[Kafka/JMQ]
        OSS[对象存储]
    end

    UI -->|HTTP SSE / Socket.IO| API
    API --> MW --> OBS --> LG
    LG -->|FunctionCall| CC --> LLM
    LG -->|ServerCall| MCP_C
    MCP_C -->|stdio / in-memory| MCP_M
    MCP_M --> TOOLS --> BABEL_API
    OBS --> JED
    OBS --> JIM
    API --> KAFKA
    TOOLS --> ES
    TOOLS --> OSS
    API --> DUCC
```

| 模块                             | 职责                                    |
| ------------------------------ | ------------------------------------- |
| **Client** (`main.py`)         | Web 服务入口、对话编排、LLM 调用、会话管理、SSE 流式输出    |
| **Server** (`babel_server.py`) | MCP 工具服务器，暴露 Babel 业务能力（生成页面、改楼层、模板等） |
| **common**                     | 公共工具、装饰器、Babel API 封装                 |
| **model**                      | Pydantic 数据模型（请求/响应/消息/工具）            |
| **datasource**                 | 数据访问层（MySQL、Redis、ES、DUCC）            |
| **experiment_lite**            | A/B 实验分流与埋点                           |

Client 与 Server 之间通过 **stdio 子进程**（生产默认）或 **in-memory transport**（进程内直连，开发/测试）通信。

---

## 二、技术栈

### 核心框架

| 类别     | 技术                      | 用途                              |
| -------- | ------------------------- | --------------------------------- |
| Web 框架 | **FastAPI** + **Uvicorn** | 异步 HTTP API                     |
| MCP      | **fastmcp** + **mcp**     | MCP 协议服务端/客户端             |
| 状态编排 | **LangGraph**             | 对话状态机（多轮 tool call 循环） |
| LLM 抽象 | **langchain-core**        | 工具/消息结构                     |
| 实时通信 | **python-socketio**       | WebSocket 对话                    |
| 消息队列 | **kafka-python**          | 异步任务/事件                     |

### 数据存储

| 技术                      | 用途                            |
| ------------------------- | ------------------------------- |
| **aiomysql** (JED)        | 会话消息、遥测、实验结果        |
| **jimdb-sdk** (JIM/Redis) | Observer 池、工具调用状态、缓存 |
| **Elasticsearch**         | 模板/内容检索                   |
| **DUCC (pyducc)**         | 动态配置（模型、提示词、开关）  |
| **boto3**                 | OSS 对象存储（截图等）          |

### AI / 算法

| 技术                    | 用途                              |
| ----------------------- | --------------------------------- |
| 大模型网关              | `gpt-proxy.jd.com` / `joyBuilder` |
| **Selenium + Chromium** | 页面截图、预览                    |
| **OpenCV + Pillow**     | 图像处理                          |
| **qdrant-client**       | 向量检索（部分场景）              |

### 运维

- **Docker** + 京东内部镜像（Python 3.10、Chromium、jimdb-sdk）
- **gunicorn** 多进程部署
- **pfinder** / **ump** 监控埋点
- 全链路 **async/await**，禁止阻塞 I/O

---

## 三、核心数据流

### 1. 主对话流（`/v2/dialogue/stream`）

这是最核心的路径，用 **SSE 流式** 返回 AI 回复：

```mermaid
sequenceDiagram
    participant User as 用户/前端
    participant Route as dialogue2 路由
    participant Pool as ObserverPool
    participant Graph as LangGraph 状态机
    participant LLM as 大模型
    participant MCP as MCP Server
    participant Babel as Babel API

    User->>Route: POST /v2/dialogue/stream
    Route->>Route: 解析请求、选 mode(classify/agent/native)
    Route->>Pool: 获取/创建 Observer
    Route->>MCP: get_tools(tags) 拉取可用工具
    Route->>Route: 工具列表注入 system prompt
    Route->>Graph: GraphStateMachine.run(observer)

    loop 状态机循环
        alt user 消息
            Graph->>Graph: FunctionCallState
            Graph->>LLM: 带 tools 的非流式调用
            LLM-->>Graph: assistant + tool_calls
        else assistant 有 tool_calls
            Graph->>Graph: ServerCallState
            Graph->>MCP: call_tool(name, args)
            MCP->>Babel: 执行业务逻辑
            Babel-->>MCP: 结果
            MCP-->>Graph: CallToolResult
            Graph->>Graph: post_tool_call 处理结果
        else tool 消息
            Graph->>Graph: SimpleCallState 流式总结
            Graph->>LLM: 流式生成最终回复
            LLM-->>User: SSE 事件流
        end
    end

    Route-->>User: event: end
```

**LangGraph 状态路由**（`classify` / `native` 模式）：

```27:68:client/service/graphs/graph.py
def get_single_graph():
    def state_route_function(state: dict[str, Any]):
        observer = state['observer']
        # ...
        match message.role:
            case "user":
                return CallModeEnum.FUNCTION_CALL
            case "assistant":
                if message.tool_calls:
                    return CallModeEnum.SERVER_CALL
                # ...
            case "tool":
                return CallModeEnum.SIMPLE_CALL
    # start → function → server → simple → end
```

| 状态节点            | 行为                              |
| ------------------- | --------------------------------- |
| `StartCallState`    | 初始化，把用户 prompt 写入 memory |
| `FunctionCallState` | 调 LLM 决定是否调用工具           |
| `ServerCallState`   | 通过 MCP 执行工具                 |
| `SimpleCallState`   | 流式生成面向用户的最终回复        |
| `EndCallState`      | 结束本轮                          |

### 2. MCP 工具调用流

```mermaid
sequenceDiagram
    participant Client as McpChatClient
    participant Sub as babel_server.py 子进程
    participant Mgr as MCPManager
    participant Tool as @mcp().tool 装饰器

    Client->>Client: _build_stdio_command(pageId, cookie, tags...)
    Client->>Sub: fastmcp Client(stdio)
    Sub->>Mgr: MCPManager.init + register_all_tools
    Mgr->>Tool: 自动发现 server/tools/babel/*.py
    Client->>Sub: call_tool_mcp(name, args)
    Tool->>Tool: 调用 Babel HTTP API / 截图 / 采样
    Sub-->>Client: CallToolResult
```

工具通过 `@mcp().tool(tags={...})` 注册，并按 **tags** 过滤（如 `editPage`、`homePage`、`agent`）：

```27:34:server/tools/babel/page.py
@mcp().tool(
    name="generate_page",
    tags={"editPage"},
    description=prompts['generate_page']
)
async def generate_page_route(context: Context, title: str, description: str, goal: str = None):
```

### 3. Observer 与会话持久化

`Observer` 是对话会话的核心状态容器：

- **memory**：消息历史（`ModelRequest`）
- **context**：`page_id`、`activity_id`、`cookie`、`erp` 等业务上下文
- **server_system_args**：传给 MCP Server 的参数
- 结束时写入 **JED MySQL**（`babel_ai_assistant_messages`）
- 通过 **ObserverPool** + **Redis** 做多进程/多请求间的会话复用

### 4. 其他数据通路

| 通路                         | 说明                                                 |
| ---------------------------- | ---------------------------------------------------- |
| **Socket.IO** (`/socket.io`) | v2 实时对话的 WebSocket 通道                         |
| **Kafka**                    | 启动时初始化 Producer/Consumer，处理异步消息         |
| **Telemetry**                | `TelemetryTraceFactory` 记录 request/tool/LLM 全链路 |
| **experiment_lite**          | 按 `page_id`/`erp` 分流，结果存 JED                  |
| **DUCC ConfigPools**         | 运行时动态读模型名、提示词、开关等                   |

---

## 四、设计要点

1. **关注点分离**：Client 负责编排与对话，Server 负责工具与 Babel 集成，通过 MCP 解耦。
2. **双传输模式**：生产用 stdio 子进程隔离；开发可用 in-memory 减少开销。
3. **Tag 驱动工具可见性**：按页面场景（编辑页/首页/agent）动态裁剪工具集。
4. **全异步**：从路由到 DB、HTTP、MCP 均为 `async def`。
5. **多模式对话**：`classify`（分类+工具）、`agent`（任务型多工具循环）、`native`（原生页生成）等，共用基础设施、图结构不同。

---

## 五、API 路由一览

| 前缀              | 功能               |
| ----------------- | ------------------ |
| `/v2/dialogue`    | 主对话（SSE 流式） |
| `/dialogue`       | v1 对话            |
| `/session`        | 会话管理           |
| `/pageAnalyze`    | 页面分析           |
| `/browser`        | 浏览器相关         |
| `/commandMode`    | 命令模式           |
| `/image`, `/text` | 算法能力           |
| `/sellpoint`      | 卖点生成           |
| `/check`          | 健康检查           |
| `/socket.io`      | WebSocket          |


# 长记忆

机制 1：Token 滑动窗口（调 LLM 前实时裁剪） 每次 get_memory() 发给大模型前，会从最新消息往前累加 token，超过上限就丢弃更早的消息（system prompt 始终保留）；
机制 2：LLM 摘要压缩（跨轮次长记忆） 消息落库后，异步触发 check_and_compress_memory()：