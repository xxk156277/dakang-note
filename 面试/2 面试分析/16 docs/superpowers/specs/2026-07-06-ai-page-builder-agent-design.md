# AI 页面搭建 Agent 设计规格

## 1. 项目目标

在 14 天、每天约 4 小时的投入下，从零完成一个可演示、可部署、可测试、可接受面试追问的 AI 页面搭建 Agent。

项目的第一优先级是补齐近期前端岗位常见的 Node.js、Agent 开发、RAG、记忆、数据库、Vibe Coding 和 CI/CD 能力，而不是打造商业级低代码平台。

项目属于离职后的独立全栈学习项目。它借鉴“AI 操作页面搭建器”这一通用业务问题，但不复制公司代码、内部接口、名称或敏感数据。

## 2. 成功标准

用户输入“创建一个蓝色夏日数码促销页，增加头图和商品区”后，系统能够：

1. 恢复当前页面、会话摘要和用户偏好。
2. 从自建知识库检索组件说明、字段协议和搭建规范。
3. 让模型选择受控工具，而不是直接修改页面 JSON 或数据库。
4. 连续执行多个页面工具，并通过 SSE 展示检索、工具调用、结果和最终回答。
5. 在画布中实时显示页面变化。
6. 对非法参数、重复调用、危险操作、版本冲突和数据库失败进行拦截。
7. 保存页面快照，支持撤销。
8. 在用户确认后，把稳定偏好写入长期记忆。
9. 通过自动测试、CI 和线上演示证明项目真实可用。

## 3. 范围

### 3.1 页面搭建器

- 页面与楼层树。
- 头图、文本、商品区等少量楼层类型。
- 页面 DSL 和字段 Schema。
- 新增、编辑、移动、删除楼层。
- 页面快照和撤销。
- 左侧楼层树、中间实时画布、右侧 AI 对话与工具时间线的三栏工作台。

### 3.2 Agent

- 单 Agent 主链路。
- 多轮 Tool Calling。
- Tool schema、参数校验和结构化结果。
- 最大循环次数、超时、中止和 Token 预算。
- 危险操作确认。
- 幂等 operationId。
- 事务、页面版本和快照恢复。
- 使用 LangChain.js `createAgent()` 建立第一条 Agent 链路。
- 使用 LangGraph.js 实现状态编排、Checkpoint、人工确认和失败恢复。

### 3.3 RAG

- 自编、脱敏的组件说明、字段协议和搭建规范。
- 文档切分和 metadata。
- Embedding 与 pgvector。
- Top-K、相似度阈值和业务字段过滤。
- 关键词与向量混合检索作为后续增强项。
- 检索来源引用。
- 小规模固定问题集的召回评估。
- 检索内容与系统指令隔离，降低文档 Prompt Injection 风险。

### 3.4 记忆

- 工作记忆：当前 Agent Run 的消息和工具结果。
- 会话记忆：消息持久化、会话摘要和页面上下文，支持刷新恢复。
- 长期记忆：用户明确确认后的品牌色、常用楼层和文案风格等偏好。
- 长期记忆包含类型、来源、过期时间和 Embedding。
- 用户可以查看、修改和删除长期记忆。

### 3.5 后台与工程

- 邮箱密码登录和密码哈希。
- JWT Access Token；Refresh Token 完整化属于 P3。
- 所有业务查询执行服务端用户隔离。
- PostgreSQL 数据建模、迁移、索引和事务。
- 结构化日志、Agent Run 和 Tool Execution Trace。
- 单元测试、集成测试和两条核心 E2E 流程。
- Docker、GitHub Actions 和云部署。

### 3.6 不在第一版范围

- Multi-Agent。
- 微服务、消息队列和分布式事务。
- 生产级海量向量检索。
- 完整低代码平台和复杂拖拽编辑。
- 多人实时协同编辑。
- OAuth、短信登录和复杂 RBAC。
- Nx、Turborepo、复杂远程缓存和共享包发布流程。
- 手写 Agent Loop 和自研 Agent Runtime。
- OpenAI Agents SDK、CrewAI 或 AutoGen 多套运行时对照实现。

## 4. 技术架构

### 4.1 仓库

项目使用 pnpm workspace 的轻量 Monorepo：

```text
ai-page-agent/
  apps/
    web/              React 前端
    api/              Node.js + Express 后台
  packages/
    shared-types/     前后端共享 DTO 和 SSE 事件
    page-dsl/         页面 DSL 与 Zod Schema
    config/           基础工程配置
```

第一版不引入 Nx 或 Turborepo。Monorepo 的主要价值是共享 Page DSL、Tool 参数和 SSE 事件类型。

### 4.2 前端

- React + TypeScript + Vite。
- 左栏：页面楼层树和当前选择。
- 中栏：页面 DSL 的实时渲染画布。
- 右栏：AI 对话、RAG 引用、工具执行时间线、确认卡片和错误状态。
- 前端不直接决定权限，也不直接写数据库。

### 4.3 后台

后台使用 Node.js 22+ + TypeScript + Express 的模块化单体。整个 API 作为一个 Node.js 进程部署，不使用 NestJS 及其 Module/DI/装饰器体系；以 Router、中间件、目录、接口和显式依赖保持清晰边界：

- `auth`：注册、登录、JWT 和身份解析。
- `pages`：页面 DSL、楼层操作、版本和快照。
- `conversations`：会话和消息。
- `agent`：LangChain/LangGraph 组装、上下文和 Run 生命周期。
- `tools`：工具注册、校验、权限、幂等和执行。
- `rag`：文档导入、切分、Embedding、检索和引用。
- `memory`：摘要、偏好候选、确认写入和记忆检索。
- `models`：OpenAI 和 DeepSeek 适配。
- `observability`：日志、Agent Run、Tool Execution 和耗时。

Agent 不直接操作 Prisma。调用关系为：

```text
LangGraph -> ToolRegistry -> pages / rag / memory -> Prisma
```

LangChain.js 提供模型、Tool、RAG 和结构化输出抽象；LangGraph.js 只负责 Agent 状态与执行编排。业务权限、事务、幂等和页面规则依然在自己的服务中，不写进 Graph 节点。

### 4.4 数据层

- PostgreSQL 保存业务关系数据。
- JSONB 保存页面 DSL、消息块、工具参数和结果。
- pgvector 保存知识切片和长期记忆的 Embedding。
- Prisma 负责大部分类型化 CRUD 和迁移。
- pgvector 查询、特殊索引和必要的查询分析允许使用原生 SQL。

## 5. 核心数据模型

### 5.1 User

- `id`
- `email`，唯一
- `passwordHash`
- `createdAt`

### 5.2 Page

- `id`
- `ownerId`
- `title`
- `dsl`，JSONB
- `version`，乐观并发控制
- `createdAt` / `updatedAt`

Page 只保存当前版本。所有服务端页面查询必须使用已认证的 userId 过滤，不能信任客户端传入的 ownerId。

### 5.3 PageSnapshot

- `id`
- `pageId`
- `version`
- `dsl`，JSONB
- `operationId`
- `createdAt`

快照用于撤销、审计和失败恢复。

### 5.4 Conversation 与 Message

Conversation：

- `id`
- `userId`
- `pageId`
- `summary`
- `status`

Message：

- `id`
- `conversationId`
- `role`
- `content`，JSONB
- `sequence`
- `createdAt`

`content` 支持 text、retrieval、tool_call、tool_result、confirmation 和 error 等块。

### 5.5 AgentRun 与 ToolExecution

AgentRun：

- `id`
- `conversationId`
- `status`
- `model`
- `inputTokens` / `outputTokens`
- `durationMs`
- `errorCode`

ToolExecution：

- `id`
- `runId`
- `toolName`
- `args` / `result`，JSONB
- `operationId`，唯一
- `status`
- `durationMs`
- `errorCode`

### 5.6 Document 与 DocumentChunk

Document 保存来源、版本和 checksum；DocumentChunk 保存切片正文、metadata 和 vector。

知识切片用于搭建规范检索，不与用户长期记忆混表。

### 5.7 Memory

- `id`
- `userId`
- `type`
- `content`
- `sourceConversationId`
- `vector`
- `confirmedAt`
- `expiresAt`
- `createdAt` / `updatedAt`

模型提取的内容首先是记忆候选，只有用户确认后才能成为长期记忆。

## 6. Agent 请求生命周期

1. Web 使用 userId、conversationId、pageId 发起请求并订阅 SSE。
2. API 校验身份、页面归属、DTO、限流和请求大小。
3. Agent 读取当前页面摘要、会话摘要和相关长期记忆。
4. RAG 检索组件规范和字段约束，并返回来源。
5. LangGraph 加载 Checkpoint，LangChain 组装模型、上下文和 Tool schemas。
6. 模型返回 Tool Calls，LangGraph 根据状态进入工具节点或结束节点。
7. Agent 中间件检查最大轮次、预算、超时和中止状态。
8. ToolRegistry 用 Zod 校验参数，执行权限、页面版本、幂等和危险确认检查。
9. PageService 在事务中保存快照、修改页面当前态并增加版本。
10. Tool Result 回填 Graph 状态；未完成时继续模型节点，完成时输出最终回答。
11. Web 持续收到 retrieval、tool_call、tool_result、confirmation、error 和 final 事件。
12. Agent 完成后更新会话摘要；潜在长期偏好必须经用户确认后写入。

## 7. 第一版工具集

- `read_page`：读取模型所需的页面摘要。
- `create_page`：创建空页面。
- `add_section`：新增受支持楼层。
- `update_section`：更新白名单字段。
- `move_section`：调整楼层顺序。
- `delete_section`：删除楼层，必须确认。
- `undo_page`：恢复上一快照。
- `search_docs`：显式检索搭建规范。

工具返回统一结构：

```ts
type ToolResult<T> =
  | { ok: true; data: T; pageVersion?: number }
  | { ok: false; code: string; message: string; retryable: boolean };
```

## 8. SSE 事件协议

第一版事件类型：

- `run.started`
- `retrieval.started`
- `retrieval.completed`
- `model.delta`
- `tool.started`
- `tool.completed`
- `tool.failed`
- `confirmation.required`
- `memory.candidate`
- `run.completed`
- `run.failed`

每个事件包含 `runId`、单调递增的 `sequence`、`timestamp` 和事件 payload。前端按 `runId + sequence` 去重和排序。

客户端中止请求时，服务端通过 AbortSignal 停止后续模型调用和未开始的工具。已经提交的事务不会伪装成取消；最终状态以 ToolExecution 和 Page version 为准。

## 9. 可靠性设计

### 9.1 五层防线

1. API：身份、限流、DTO 和请求大小。
2. Agent：最大轮次、超时、中止和 Token 预算。
3. Tool：Zod、白名单、权限、operationId 和危险确认。
4. Domain：页面状态、字段约束和版本冲突。
5. Database：事务、唯一约束、快照和回滚。

### 9.2 错误类型

- 模型超时、限流、非法 Tool Call 和循环不终止。
- 工具参数非法、工具不存在、重复 operationId 和权限不足。
- 页面版本冲突、事务失败和撤销冲突。
- RAG 零召回、低相关、错误引用和恶意文档内容。
- SSE 断连、中止、重复事件和客户端恢复。
- 记忆错误提取、敏感信息、过期和用户删除。

业务错误使用稳定错误码；日志保存技术细节，前端消息不泄露内部堆栈、Prompt、Token 或数据库信息。

## 10. 测试策略

### 10.1 单元测试

- Page DSL 和 Zod schema。
- 所有工具的成功与失败分支。
- 页面版本、operationId 和撤销。
- 文档切分、metadata 和检索过滤。
- 会话摘要、记忆候选和确认写入。
- 身份与页面归属规则。

### 10.2 集成测试

- Express API + PostgreSQL 测试数据库。
- LangGraph 工作流 + 可控 Fake Chat Model。
- Tool Calling + PageService + 事务和快照。
- RAG 导入、Embedding stub、pgvector 查询和引用。
- SSE 事件顺序、中止和失败终态。

业务测试默认使用可控 Fake Model，不依赖真实模型随机输出。

### 10.3 E2E 与在线评估

- 黄金路径一：自然语言创建页面并连续新增两个楼层。
- 黄金路径二：修改、危险删除确认和撤销。
- 少量真实模型冒烟测试。
- 固定问题集验证 RAG 召回和引用。

## 11. CI/CD

Pull Request 门禁：

```text
lint -> typecheck -> unit -> integration -> build -> Docker image
```

`main` 分支通过后部署测试环境。数据库迁移使用显式部署步骤，不在应用启动时自动执行。密钥只通过部署平台 Secrets 注入，不进入仓库、镜像或日志。

## 12. 14 天垂直切片路线

每天约 4 小时：45 分钟原理、120 分钟实现、45 分钟测试调试、30 分钟面试复盘。

| 天 | 学习主题 | 必须交付 |
|---|---|---|
| 1 | Node.js、HTTP、Express 请求生命周期 | 健康检查、Router/Service、Zod 校验中间件和统一错误中间件 |
| 2 | Monorepo、Page DSL、Zod | 共享协议并渲染静态页面 |
| 3 | PostgreSQL、Prisma、迁移和关系 | 页面 CRUD 与数据库迁移 |
| 4 | 事务、JSONB、版本和快照 | 页面工具与撤销 |
| 5 | SSE、Stream、中止和事件协议 | 流式显示模拟 Agent 事件 |
| 6 | LangChain.js、Tool Calling 与结构化输出 | `createAgent()` 调用页面工具 |
| 7 | LangGraph.js、状态图、Checkpoint 与 Interrupt | 可暂停、确认、恢复的 Agent 工作流 |
| 8 | Embedding、切分与 pgvector | 导入知识并完成语义检索 |
| 9 | RAG、引用、过滤和评估 | Agent 基于规范操作并展示引用 |
| 10 | 工作记忆和会话摘要 | 刷新后恢复上下文 |
| 11 | 长期记忆、确认、过期和删除 | 偏好影响下一次搭建 |
| 12 | Auth、密码哈希、JWT、数据隔离 | 登录和跨用户访问阻断 |
| 13 | LangGraph 集成测试、Trace 与 E2E | 核心测试和 Agent Trace |
| 14 | Docker、GitHub Actions、部署和复盘 | 线上演示、CI、README 和讲述稿 |

优先级：

- P0：Node/Express、数据库、SSE、LangChain/LangGraph、Tool Calling、Page DSL。
- P1：RAG、会话记忆、长期记忆、错误恢复、核心测试。
- P2：鉴权、Docker、GitHub Actions、部署、可观测性和轻量 Monorepo。
- P3：Refresh Token 完善、混合检索调优、UI 精修和额外工具。

若进度落后，按 P3、P2 的非必要完善项顺序缩减，不能牺牲 LangGraph Agent 主链路、RAG、分层记忆和可靠 Tool Calling。

## 13. 事实边界与面试表达

公司项目真实职责：AI 对话前端和 AI 指令执行层。babel-mcp、Agent Runtime、模型编排和服务端工具调度由后台团队负责。

个人项目完成后可表述为：离职后基于相似领域问题，从零独立实现 Node.js + Express 后台、LangChain/LangGraph Agent 工作流、Tool Calling、RAG、分层记忆、PostgreSQL 数据建模、SSE、测试和 CI/CD。

公司生产经历与个人深化必须分别陈述，不能把个人复刻获得的能力倒推成在职贡献。

## 14. 核心设计决策、替代方案与选择理由

这一节是学习和面试的重点。项目不把技术选型当作固定答案，而是记录它解决的问题、同类方案、当前选择和未来替换条件。

### 14.1 为什么使用 pnpm workspace Monorepo

要解决的问题：前端渲染 Page DSL，后台生成和校验 Tool 参数，二者必须遵守同一套类型和 Schema。

候选方案：

- 前后端独立仓库：边界最彻底，但共享协议需要发布 npm 包或复制代码，14 天项目维护成本高。
- 普通单仓库但无 workspace：目录简单，但依赖、脚本和共享包管理不规范。
- pnpm workspace：一个仓库管理多个应用和共享包，成本较低。
- Nx/Turborepo：增加任务编排、缓存和依赖图能力，但当前规模用不到。

当前选择 pnpm workspace，因为它用约半天学习成本解决共享协议和统一 CI 问题，又不会引入复杂构建平台。若未来应用和团队明显增多、CI 时间成为瓶颈，再评估 Turborepo 或 Nx。

### 14.2 为什么使用 Node.js + Express 模块化单体

要解决的问题：项目同时有鉴权、页面、Agent、工具、RAG、记忆和日志，需要清晰边界，但没有真实流量和团队规模支撑微服务。

候选方案：

- Express：轻量、生态成熟、资料和岗位覆盖广，能直接学习 Router、中间件和 Node.js HTTP 生命周期；Schema、日志和类型约束需要自行组装。
- Fastify：自带更强的 Schema、插件、Hook 和日志体系，但当前项目优先学习更普遍的 Express 中间件模型。
- Koa：洋葱模型简洁，但内建能力更少，需要更多生态选型。
- NestJS：后台分层和生态完整，但 Module/DI/装饰器体系增加了当前的学习面。
- Next.js API/Server Actions：适合 React 一体化产品，但不利于集中学习独立后台架构和长生命周期 Agent 服务。
- 微服务：可独立扩缩容和部署，但引入网络通信、服务治理和分布式一致性。

当前选择 Express 模块化单体，因为用户要在短期内理解 Node.js 后台本质，同时补齐国内岗位常见的 Express 经验。Express 可以承载 REST、SSE、鉴权和 Agent 长请求；项目用 Zod 实现运行时校验，用统一中间件处理 requestId、日志、错误和鉴权。项目保持单进程、一次部署和一个事务边界；未来只在出现独立扩缩容需求时拆分服务。

### 14.3 为什么使用 PostgreSQL，而不是 MySQL、MongoDB 或 SQLite

要解决的问题：同时保存强关系业务数据、页面 DSL、事务快照、会话、记忆和向量。

候选方案：

- MySQL：成熟普及，适合关系业务；也可以完成大部分需求，但本项目希望直接利用 PostgreSQL 的 JSONB 和扩展生态。
- MongoDB：文档结构灵活，适合变化大的 JSON；但页面、用户、会话、工具执行和快照之间存在明确关系与事务需求。
- SQLite：零运维、适合本地 Demo；不适合作为本项目学习部署、并发、权限和数据库服务运维的主要载体。
- PostgreSQL：关系、约束、事务、JSONB、全文能力和扩展生态集中在一个数据库。

当前选择 PostgreSQL，以一套数据库覆盖后台基础和 AI 数据需求。若目标环境已有 MySQL，业务关系部分完全可以迁移；这不是把 PostgreSQL 当成唯一正确答案。

### 14.4 为什么使用 Prisma

要解决的问题：用户来自前端背景，需要在有限时间内建立类型化数据访问、关系、迁移和事务能力。

候选方案：

- 原生 SQL/驱动：控制力和学习价值最高，但 CRUD 样板多，容易拖慢主链路。
- TypeORM：装饰器和 Active Record/Data Mapper 选择丰富，但类型与数据库 Schema 之间仍需要更多约定。
- Drizzle：贴近 SQL、类型推导好，对 PostgreSQL 特性表达直接。
- Prisma：Schema 清晰、Client 类型友好、迁移和开发工具易上手。

当前选择 Prisma 降低初期门槛，但课程必须补 SQL、索引、事务、N+1、查询计划和原生 pgvector 查询。若项目更强调复杂 SQL 和 PostgreSQL 特性，Drizzle 也是合理替代。

### 14.5 为什么使用 pgvector，而不是独立向量数据库

要解决的问题：知识库和长期记忆需要向量检索，但第一版数据规模很小，还需要按组件类型、版本、用户等普通字段过滤。

候选方案：

- pgvector：与业务数据共库，事务和过滤简单，基础设施最少。
- Pinecone：托管服务，运维少，但增加外部依赖和费用。
- Qdrant：专用向量数据库，过滤和检索能力完整，适合独立服务。
- Milvus：适合更大规模和分布式向量检索，第一版明显过重。
- Elasticsearch/OpenSearch：适合关键词、全文、过滤和向量混合检索，但部署和调优成本更高。

当前选择 pgvector，以最低系统复杂度完成 RAG 和记忆检索。若向量规模、吞吐或召回需求成为独立瓶颈，再拆分 Qdrant、Milvus、Pinecone 或搜索引擎。

### 14.6 为什么使用 REST + SSE，而不是 WebSocket

要解决的问题：普通资源操作是请求响应；Agent 需要服务端持续推送检索、模型增量、工具状态和最终结果。

候选方案：

- 轮询：实现简单，但延迟、请求开销和事件一致性较差。
- WebSocket：全双工，适合高频双向实时协作；连接管理和重连协议更复杂。
- HTTP Streaming：灵活，但需要自行定义解析和事件边界。
- SSE：基于 HTTP 的单向事件流，天然适合服务端向浏览器推送 Agent 过程。

当前选择 REST 管理资源、SSE 承载 Agent 流。用户中止通过独立取消动作或关闭请求触发 AbortSignal。若未来出现多人实时协作、高频双向光标或客户端事件，再引入 WebSocket。

### 14.7 为什么使用 LangChain.js + LangGraph.js

要解决的问题：项目需要 Tool Calling、RAG、状态、记忆、人工确认和失败恢复，但不应在 14 天内自研 Agent Runtime。

候选方案：

- 模型官方 SDK + Function Calling：依赖最少，但需自行处理状态持久化、暂停恢复和工具循环。
- OpenAI Agents SDK：开始快，但项目还需要 DeepSeek/国内模型和更显式的图工作流。
- LangChain.js + LangGraph.js：前者统一模型、Tool 和 RAG，后者提供有状态工作流、Checkpoint、Interrupt 和持久执行。
- Dify/Coze：适合快速原型和平台配置，但会弱化独立 Node.js 后台、工具治理和业务事务的代码证据。

当前先使用 LangChain.js `createAgent()` 跑通模型与页面 Tools，再将主链路显式建模为 LangGraph `StateGraph`。课程会讲清模型节点、工具节点、条件边和停止条件，但不再实现第二套手写 Loop。这样既保留底层理解，又将时间用在 RAG、记忆、可靠性和部署上。

### 14.8 为什么 RAG 不只做“向量检索 Top-K”

要解决的问题：模型必须根据组件字段、版本和搭建约束采取行动，单纯相似度可能召回旧版本或不适用组件。

候选方案：

- 长 Prompt 塞入全部文档：实现快，但上下文成本高、更新困难。
- 纯向量检索：语义召回好，但精确术语、版本和过滤可能不足。
- 纯关键词/BM25：精确词命中好，但同义表达和自然语言召回较弱。
- 混合检索：结合关键词、向量、metadata 过滤和重排，效果更稳但实现更复杂。

第一版实现向量检索 + metadata 过滤 + 阈值 + 引用 + 固定问题集评估；混合检索列为 P3。在没有评估数据前，不以增加重排模型或复杂 Pipeline 冒充效果提升。

### 14.9 为什么记忆分为工作、会话和长期三层

要解决的问题：模型需要当前任务上下文、跨刷新连续性和稳定用户偏好，但不能把所有历史消息永久塞入 Prompt。

候选方案：

- 全量历史消息：实现简单，但成本、噪音和隐私风险持续增长。
- 只做摘要：上下文短，但容易丢失具体操作证据。
- 向量化所有消息：可检索，但会把临时信息误当长期偏好。
- 分层记忆：按生命周期和可信度分别管理。

当前采用工作记忆、会话摘要和经用户确认的长期记忆。长期记忆可查看、修改、删除和过期。未来只有在真实使用数据证明需要时，才增加自动重要度评分和更复杂衰减策略。

### 14.10 为什么需要快照、版本和 operationId

要解决的问题：模型可能重复调用、网络可能重试、多个请求可能同时修改页面，危险操作还需要撤销。

候选方案：

- 直接覆盖 Page.dsl：最简单，但无法审计、撤销或处理冲突。
- 保存完整快照：实现直接、恢复可靠，但占用更多空间。
- 保存 JSON Patch/事件溯源：历史精细、空间可能更省，但重放和迁移复杂。

第一版保存当前 Page + 完整 PageSnapshot，使用 version 做乐观并发控制，使用唯一 operationId 防止重复执行。页面 DSL 很小，完整快照的简单性优于事件溯源。若页面巨大、历史很多，再考虑差量快照或事件模型。

### 14.11 为什么模型测试使用 Fake Model

要解决的问题：真实模型输出具有随机性、费用和网络依赖，不能作为业务回归测试的唯一基础。

候选方案：

- 所有测试调用真实模型：接近线上，但慢、贵且不稳定。
- Mock HTTP 响应：快速，但可能过度贴合 SDK 实现。
- Fake Model 接口：由测试脚本输出预定 Tool Calls，验证 Agent、工具、事务和事件协议。
- 录制回放：兼顾真实性，但 Fixture 更新和敏感信息管理更复杂。

第一版以 Fake Model 做确定性测试，加少量真实模型冒烟和 RAG 固定问题集评估。这样能区分“业务逻辑正确”和“模型效果可接受”。

### 14.12 为什么 CI/CD 使用 Docker + GitHub Actions

要解决的问题：本地能运行不等于可复现交付；面试需要可验证的自动化证据。

候选方案：

- 手工部署：学习成本低，但不可重复、容易漏步骤。
- 平台原生 Buildpack：部署快，但 Docker 和环境边界学习较少。
- Docker + GitHub Actions：环境一致、流程透明，覆盖 lint、测试、构建和部署。
- Kubernetes：适合复杂生产编排，第一版完全过重。

当前选择 Docker + GitHub Actions。数据库迁移作为显式部署步骤，Secret 由平台注入。若部署平台能直接消费 Docker 镜像，就不增加 Kubernetes。

## 15. Vibe Coding 证据

Vibe Coding 不以“AI 写了多少代码”衡量，而以以下可审查产物证明：

- 需求和设计规格。
- 分阶段实现计划。
- 每个切片的验收测试。
- AI 生成代码的人工审查记录。
- 关键架构决策和替代方案。
- 错误复现、日志和修复过程。
- CI 结果和部署产物。

每个模块必须能够回答：为什么这样设计、数据如何流动、失败如何处理、替代方案是什么。
