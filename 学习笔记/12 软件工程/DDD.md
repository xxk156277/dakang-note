领域驱动开发

> 围绕业务规则划分边界，让业务概念、业务行为、数据持久化彼此解耦。

### 概念

**Application**：管流程
- **Application Service（应用服务）**：编排一次完整 Use Case，但尽量不包含核心业务规则。

**Domain**：管规则
- **Entity（实体）**：靠唯一身份判断是不是“同一个东西”，比如 `Document(id=123)`。
- **Value Object（值对象）**：没有独立身份，只看值，比如 `Citation(sourcePath）。
- **Aggregate（聚合）**：把一组强相关对象包成一个一致性边界，比如 `Document + Chunks`。
- **Repository（仓储）**：负责聚合的读取和保存，对领域层隐藏数据库细节。
- **Bounded Context（限界上下文）**：一个业务概念在哪个范围内是什么意思？

**Infrastructure**：管技术实现

### 从简单RAG系统看DDD

```text
┌──────────────────────┐
│ Application          │
│ IngestDocument       │ 决定「先做什么，再做什么」
│ SearchKnowledge      │
│ AskQuestion          │
└──────────┬───────────┘
           ↓
┌──────────────────────┐
│ Domain               │
│ Document             │
│ Chunk                │ 决定「什么才是合法的」
│ Citation             │
│ ChunkingService      │
└──────────┬───────────┘
           ↑
       interface
           ↓
┌──────────────────────┐
│ Infrastructure       │
│ PostgresRepository   │ 决定「具体怎么实现」
│ OpenAIEmbedding      │
│ MarkdownParser       │
└──────────────────────┘
```

### DDD 是 业务视角

> “文档”这个东西在业务里到底是什么？

例如：

```
RAG中Document
├─ 有唯一身份
├─ 内容变化后 hash 必须变化
├─ 内容变化可能导致 chunk 重建
├─ chunk 必须属于某个 document
└─ chunk 不能随便脱离 document 修改

DDD - 业务行为
document.updateContent(content)

数据操作行为
document.content = content
document.contentHash = hash(content)
chunks = split(content)
```

类比前端逻辑

```text
React Component 状态 + 修改状态的行为 

↓ 放大到业务系统 

DDD Aggregate 领域状态 + 修改领域状态的业务规则
```

>DDD 管的不是 UI 状态，而是：**整个业务世界中的一致性**

看到interface时，要多问一句：

>谁有权修改它？修改之后必须同时发生什么？哪些规则绝对不能被破坏？