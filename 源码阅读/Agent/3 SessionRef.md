
`SessionRef`是一种**会话复合引用设计**：

> 客户端和各模块不直接传递完整Session、运行进程或文件路径，而是传递一个稳定、轻量、可校验的引用，由服务端通过它定位会话。

典型结构：

```ts
interface SessionRef {
  projectId: string; // 会话所属的项目或工作空间
  sessionId: string; // 项目内的具体会话
}
```

```
SessionRef ≠ Session数据
SessionRef ≠ Agent进程
SessionRef ≠ 聊天历史

SessionRef只是“找到Session的地址”
```

## 一、为什么需要SessionRef

简单Demo可能只有：

```
prompt(sessionId, input);
```

但在Coding Agent或多项目工作台中，通常存在：

```
Project A
├── Session 001
└── Session 002

Project B
├── Session 001
└── Session 003
```

只传`sessionId="001"`可能无法确定：

- 它属于哪个项目？
- 应该在哪个工作目录执行？
- 当前用户能否访问？
- 应该恢复哪个历史记录？
- 应该连接哪个Agent进程？
- 事件应该推送给哪个前端页面？

所以使用：

```
const ref: SessionRef = {
  projectId: "project-a",
  sessionId: "session-001",
};
```

## 二、整体架构

```
React / Electron客户端
        │
        │ SessionRef + 用户操作
        ▼
API / RPC入口
        │
        ▼
SessionRef校验
        │
        ├─ projectId是否合法
        ├─ sessionId是否合法
        └─ 当前用户是否有权限
        │
        ▼
ProjectRegistry
        │
        └─ projectId → 项目目录/Worktree/配置
        │
        ▼
SessionManager
        │
        ├─ 查找存活的Session Runtime
        └─ 不存在则创建或恢复
        │
        ▼
SessionStore
        │
        ├─ 消息历史
        ├─ Context状态
        ├─任务进度
        └─ Session元数据
        │
        ▼
Agent Runtime / Agent进程
        │
        ├─ 调用模型
        ├─ 执行Tool
        ├─ 写入状态
        └─ 推送事件
```

## 三、相关模块

### 1. SessionRef类型

只描述稳定身份：

```
interface SessionRef {
  projectId: string; // 稳定项目ID，不是客户端传入的文件路径
  sessionId: string; // 稳定会话ID
}
```

不要随意加入：

```
interface BadSessionRef {
  projectPath: string; // 不安全：客户端控制服务端目录
  model: string;       // 可变配置，不属于身份
  processId: number;   // 进程重启后失效
  token: string;       // 凭证不应进入会话引用
}
```

### 2. ProjectRegistry

维护可信映射：

```
projectId
   ↓
可信项目目录
Worktree
项目配置
权限范围
```

客户端只能提供`projectId`，服务端决定它对应哪个真实目录。

### 3. SessionStore

负责持久化Session：

```
interface SessionSnapshot {
  ref: SessionRef;      // 会话身份
  messages: Message[];  // 原始消息历史
  contextState: object; // 上下文压缩状态
  updatedAt: string;    // 最近更新时间
}
```

### 4. SessionManager

负责管理“活着的Session”：

```
SessionRef
   ↓
是否已有Runtime？
   ├─ 有：复用现有Runtime
   └─ 无：读取Snapshot并恢复Runtime
```

通常使用规范化Key：

```
function toSessionKey(ref: SessionRef): string {
  // 使用两个稳定ID生成运行时唯一Key。
  return `${ref.projectId}:${ref.sessionId}`;
}
```

### 5. Agent Runtime

真正执行：

- 组装Context。
- 调用模型。
- 执行Tool。
- 保存消息。
- 发出流式事件。
- 处理中断和恢复。

SessionRef不执行这些操作，只负责定位Runtime。

## 四、完整流程

### 创建Session

```
用户选择项目
→ 客户端发送projectId
→ 服务端验证项目和权限
→ 生成sessionId
→ 创建SessionSnapshot
→ 返回SessionRef
```

### 发送消息

```
prompt(SessionRef, input)
→ 校验SessionRef
→ 解析Project
→ SessionManager定位Runtime
→ AgentLoop执行
→ SessionStore持久化
→ 事件携带SessionRef返回前端
```

### 恢复Session

```
客户端保存SessionRef
→ 应用重启
→ resume(SessionRef)
→ 服务端加载SessionSnapshot
→ 重建Agent Runtime
→ 恢复消息和上下文状态
```

注意：

> 恢复的是Session状态，不是恢复原来的操作系统进程。

### 订阅事件

```
subscribe(SessionRef)
→ 接收该Session的text/tool/status/error事件
```

每个事件也应携带引用：

```
interface SessionEvent {
  ref: SessionRef; // 事件属于哪个会话
  type: "text" | "tool" | "status" | "error";
  payload: unknown;
}
```

## 五、主要优点

### 1. 避免身份冲突

`projectId + sessionId`比裸`sessionId`更完整。

### 2. 建立安全边界

客户端不能直接决定：

- 服务端文件路径。
- Worktree目录。
- Agent进程。
- 数据库位置。

### 3. 支持进程重启

Runtime可以消失，但SessionRef保持稳定：

```
同一个SessionRef
→ 原Runtime已退出
→ 从Store恢复新Runtime
```

### 4. 解耦模块

前端、RPC、持久化、Runtime都围绕同一个引用通信，不需要互相持有复杂对象。

### 5. 支持并发Session

```
SessionRef A → Runtime A
SessionRef B → Runtime B
```

SessionManager可以保证同一个Session只有一个主要运行时Owner。

### 6. 方便观测和排障

日志、Trace、事件、Tool调用都可以关联：

```
projectId + sessionId + turnId + traceId
```

## 六、适用场景

特别适合：

- Coding Agent桌面工作台。
- 一个用户同时打开多个项目。
- 每个项目包含多个Agent会话。
- Session需要跨进程或重启恢复。
- Web、Electron、CLI共同访问会话。
- 多租户SaaS中的工作空间会话。
- 后台长任务和流式事件订阅。

不一定需要的场景：

- 单进程聊天Demo。
- 只有一个项目。
- 会话完全不持久化。
- Session ID已经全局唯一且没有项目作用域。

## 七、容易混淆的概念

|概念|作用|
|---|---|
|`SessionRef`|找到Session|
|`SessionSnapshot`|保存Session状态|
|`SessionRuntime`|当前运行中的Agent实例|
|`sessionId`|Session自身ID|
|`projectId`|Session所属作用域|
|`turnId`|一轮用户输入和回答|
|`traceId`|一次执行的观测链路|
|`processId`|当前操作系统进程，不稳定|

最核心的关系是：

```
SessionRef
   ↓ 定位
SessionSnapshot
   ↓ 恢复
SessionRuntime
   ↓ 执行
Turn / Model / Tool
   ↓ 记录
Trace与Session事件
```