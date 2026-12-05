[规则自检] 已读 AGENTS.md：是；已读架构快照：是；已加载专题文档：无；已扫问题索引：是（未命中）；改动边界：仅限用户请求，未修改文件

`babel-tower` 的 AI Coding Harness 结构如下：

```text
babel-tower/
├── AGENTS.md                         # AI 总入口：任务路由、红线、工作流程
├── .skillshare/
│   └── config.yaml                   # 项目级 Skills 同步配置
│
└── ai/
    ├── architecture/                 # 项目知识与架构上下文
    │   ├── architecture-snapshot.md  # 每次任务默认必读的快速总图
    │   ├── architecture.md           # 完整项目架构
    │   ├── floor-architecture.md
    │   ├── babelTemplates-architecture.md
    │   ├── wireless-wq-left-template-panel-architecture.md
    │   ├── preview-architecture.md
    │   ├── flexcube-architecture.md
    │   ├── ihub-floor-architecture.md
    │   ├── floor-period-architecture.md
    │   └── dark-big-screen-architecture.md
    │
    ├── issues/                       # 历史错误与防错记忆
    │   ├── issues-index.md           # 关键词路由索引
    │   └── issues-log.md             # 反模式、案例和自查清单
    │
    ├── skills/                       # 针对具体任务的执行手册
    │   ├── babel-code-review/
    │   │   └── SKILL.md
    │   ├── babel-command-development/
    │   │   └── SKILL.md
    │   ├── babel-ducc-function-gray/
    │   │   └── SKILL.md
    │   ├── floor-after-tpl-create-fix/
    │   │   └── SKILL.md
    │   └── project-skill-management/
    │       ├── SKILL.md
    │       ├── agents/
    │       │   └── openai.yaml
    │       └── scripts/
    │           ├── project-skills.js
    │           └── project-skills.test.js
    │
    ├── dependency-policy.md          # 依赖新增、升级和复用规则
    ├── ui-library-policy.md          # JDesign 与 antd 的选择规则
    │
    └── hooks/
        └── project-skills-post-pull.sh
                                       # git pull 后检查 Skills 同步状态
```

执行关系可以简化为：

```mermaid
flowchart TD
    A["收到任务"] --> B["AGENTS.md"]
    B --> C["读取架构快照"]
    C --> D["扫描 issues-index"]
    D --> E{"任务是否命中特定场景"}
    E -->|业务领域| F["加载 architecture 专题"]
    E -->|标准任务| G["加载对应 SKILL"]
    E -->|依赖或 UI| H["加载对应 Policy"]
    F --> I["分析、实现与验证"]
    G --> I
    H --> I
```

整体可以分成四层：

| 层级 | 目录 | 职责 |
|---|---|---|
| 入口与路由层 | `AGENTS.md` | 决定 AI 应读取什么、遵守什么 |
| 知识层 | `ai/architecture` | 告诉 AI 系统实际上如何工作 |
| 决策与执行层 | `policy`、`ai/skills` | 告诉 AI 应该如何设计和执行任务 |
| 反馈与治理层 | `ai/issues`、`hooks`、`.skillshare` | 沉淀错误，并维护 Harness 的分发与更新 |

[规则自检] 已读 AGENTS.md：是；已读架构快照：是；已加载专题文档：无；已扫问题索引：是（未命中）；改动边界：仅限用户请求，未修改文件

## 先建立面试认知

可以把 AI Coding 分成四个层次：

```text
代码补全
  ↓
对话式编码
  ↓
Coding Agent：可以读取、修改代码并执行命令
  ↓
AI Coding Harness：让 Agent 在真实项目中稳定、安全地完成任务
```

Harness 可以理解为：

```text
Coding Agent = Model + Harness

Harness = 上下文 + 规则 + 工具 + 执行流程 + 验证反馈 + 权限控制
```

`babel-tower` 的 `ai/` 目录属于**项目级 Coding Harness**。它主要约束现成的 Codex、Claude、Cursor 等 Coding Agent，而不是自己实现模型调用和 Agent Loop。

---

## 面试开场回答

> 在 babel-tower 这种大型遗留前端项目中，仅给 AI 源码是不够的。项目同时存在 H5、WQ、PC 三端，国内站和国际站，以及新旧楼层生命周期等复杂约束。  
>   
> 因此我们建设了一套项目级 AI Coding Harness。通过 `AGENTS.md` 进行任务路由；通过架构快照和专题文档提供渐进式上下文；通过 Skills 固化 Code Review、搭建指令和灰度开发流程；通过 Policy 限制依赖与 UI 库选择；通过 Issues 记录历史事故并形成自查清单。  
>   
> 它解决的核心问题不是让 AI 写代码更快，而是减少 AI 在缺少项目隐性知识时出现的误改、漏改和影响面扩大。目前它仍以文档软约束为主，缺少自动化评测、强制门禁和效果指标，是后续需要重点完善的方向。

---

## 高频面试题与项目回答

### 1. Prompt Engineering、Context Engineering、Harness Engineering 有什么区别？

> Prompt Engineering 关注单次指令如何表达；Context Engineering 关注模型当前应该看到哪些信息；Harness Engineering 则关注 Agent 完成整个任务所需要的规则、工具、反馈和控制系统。  
>   
> babel-tower 使用架构快照控制基础上下文，再根据任务路由加载专题文档和 Skill，属于 Context Engineering；Issues、Hooks、构建验证和权限边界共同构成 Harness。

### 2. 为什么不把所有项目文档一次性提供给 AI？

> 上下文窗口不是越满越好。无关内容会增加 Token 成本，并降低模型对关键约束的注意力。  
>   
> 项目采用渐进式加载：默认只读架构快照；遇到楼层、预览、Flexcube 等任务时再加载对应专题文档；命中历史问题关键词时才读取具体自查清单。

### 3. `AGENTS.md` 的作用是什么？

> 它是项目级 Agent 入口和任务路由器，规定每次任务必须读取的基础上下文、红线、验证要求和专题文档加载条件。  
>   
> 例如 UI 任务必须加载 UI Library Policy；涉及跨模块搭建能力时优先检索已有搭建指令，避免 AI 直接耦合 Redux 或 UI。

### 4. Skills 和普通文档有什么区别？

> 架构文档回答“系统如何工作”；Skill 回答“某类任务应该如何执行”。  
>   
> 例如 `babel-command-development` 不只是介绍搭建指令，还要求 AI 先定位人工真源、定义参数与返回契约、复用 Saga/Service，并验证成功和失败路径。

### 5. 如何减少 AI 幻觉和错误修改？

> 第一层是提供准确的项目事实源；第二层是限制改动边界；第三层是让 AI 使用代码搜索和测试验证判断；第四层是把已发生的问题沉淀为检查规则。  
>   
> babel-tower 的 Issues 记录过“写 Redux 后立即保存导致读取旧状态”等真实事故。后续任务命中“写后读、保存、预览”等关键词时，AI 必须执行对应自查。

### 6. 前端项目的 AI Coding Harness 有哪些特殊要求？

> 前端验证不能只看单元测试，还需要覆盖浏览器行为、视觉效果、性能、可访问性、国际化和构建产物。  
>   
> 对 babel-tower，还需要检查 H5/WQ/PC、站点、语言三维影响，以及搭建器 UI 国际化和活动页素材国际化是否混用。

### 7. 为什么面向 AI 的业务能力要通过 Command，而不是直接操作 Redux？

> Redux Action 通常暴露内部实现，缺少稳定契约、权限边界和统一错误返回。Command 可以将已有 Saga、Service 和 Selector 封装成稳定能力，同时定义参数、返回值、超时与失败语义。  
>   
> 项目的搭建指令统一返回 `{subCode, message, data}`，可供 AI、iframe 和跨模块调用。

### 8. 如何评估 Harness 是否有效？

应该建立固定任务集，对比引入 Harness 前后的：

- 任务一次完成率与返工次数
- 构建、Lint、测试通过率
- AI 修改后人工 Review 问题数
- 越界修改、错误依赖和跨端回归数量
- 平均 Token、执行时间和人工介入次数
- 线上缺陷率与回滚率

目前 babel-tower **尚未建立这套量化评测体系**，主要依赖规则沉淀和人工感知。

### 9. 如何处理 AI 生成代码的安全风险？

> 对工具调用实行最小权限；高风险操作要求人工确认；限制可修改目录；验证依赖来源；保护密钥和生产环境；最终通过 CI、安全扫描和 Code Review 门禁。  
>   
> 当前项目有依赖修改红线和最小改动要求，但还缺少机器级目录权限、危险命令拦截和自动安全扫描闭环。

### 10. Harness 会不会过度约束 AI？

> 会。过多规则可能增加上下文成本，使 AI 机械执行过时约束。Harness 应记录稳定的不变量，而不是记录每个实现细节，并通过评测持续删除失效规则。  
>   
> babel-tower 已采用“快照 + 按需专题”的方式控制上下文，但尚未建立规则命中率和过期规则清理机制。

---

## 项目当前缺点

1. **主要是软约束**：AI 可以忽略文档，缺少 CI 强制门禁。
2. **没有 Eval 数据集**：无法证明 Harness 让正确率提升了多少。
3. **缺少效果监控**：没有统计任务成功率、返工率、Token 成本和规则命中率。
4. **文档可能漂移**：多数专题没有统一的最近核验日期和负责人。
5. **存在失效链接**：此前扫描发现 DUCC Skill 内有 26 个错误相对链接。
6. **前端验证不足**：缺少视觉回归、浏览器自动化、性能预算和可访问性检查。
7. **安全控制不足**：依赖和危险操作主要依赖文字规则。
8. **Issues 样本较少**：目前仅沉淀三类历史反模式。
9. **Skills 分发未完全闭环**：本机未安装 `skillshare`，无法验证同步漂移。
10. **缺少业务验收 Oracle**：构建通过不代表楼层添加、保存、预览链路正确。

---

## 改进方向

```mermaid
flowchart LR
    A["文档型软约束"] --> B["自动检查"]
    B --> C["固定任务 Eval"]
    C --> D["指标与失败归因"]
    D --> E["根据失败持续更新 Harness"]
```

面试中可以总结为：

> 下一步我会把 Harness 从“文档指导系统”升级为“可度量、可执行的工程系统”：建立真实历史任务 Eval；增加文档链接、影响面、Lint、构建和浏览器验证门禁；记录成功率与人工介入次数；再根据失败原因更新 Skills 和 Issues，形成闭环。

行业参考：[OpenAI Harness Engineering](https://openai.com/index/harness-engineering/)、[Anthropic Context Engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)、[Anthropic Agent Evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents)、[Martin Fowler Harness Engineering](https://martinfowler.com/articles/harness-engineering.html)。