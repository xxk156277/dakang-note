
# harness究竟是什么

## 问题：

```text
那到底是什么harness，我们来讨论一下这个问题，加深我自己对harness的理解：

首先，我认为harness是对LLM之外的工程化见识，主要分为三层：约束层（规则，架构快照、知识地图、历史bug、权限等）、增强层（skill、tool、mcp）、验证层（审核效果，测试LLM输出效果等）

以上是我对harness概念上的理解，但是从实践上，开始有歧义了：

我认为的harness，发生在Agent的开发上，比如：
model Providers：模型适配层
	-> AgentLoop & Agent runTime：控制每一次turn的流程，涵盖各个环节 - 增强层
	-> Tool、skill、mcp：增强模型的能力 - 增强层
	-> context：管理上下文，包括组装、压缩、总结摘要等 - 不确定是什么层
	-> auth：鉴权，工具调用、文件读写删、账号权限等 - 约束层
	-> memory：记忆管理，按需求沉淀用户画像，长任务工作进度和确定性结论等 - 增强层
	-> session：会话管理，包括：短线重连，跨会话记忆 - 增强层
	-> hook： 钩子，定义loop声明周期，方便在各个地方插入逻辑 - 增强层
	-> 子Agent：增强层

但是文档中说的都是Agent.md，验证脚本等，似乎并不是Agent开发，以及以前有个skill也说成是harness

所以，基于以上的内容，请说明：

1. 我说的是否正确，还缺少那些东西，不同模块分类是否正确
2. harness究竟是什么
```

## 分析：

> 问题：Harness 的“作用分类”和“系统模块分类”混在了一起

## Harness的准确定义：

harness是包裹在LLM周围，控制LLM如何获取信息、采取行动、保存状态和结果验证的一整套工程运行环境；

harness是一套思想，不是具体的工程代码，他可以是代码，也可以是Agent.md文档

## 约束层、增强层、验证层

这三层的抽象理解是对的，但在Agent中，并不是某个模块属于某个层，而是每个模块甚至原子，都体现了这三层

比如：
```text
- Tool 给模型操作文件的能力：增强。
- Tool Schema 限制参数：约束。
- Tool Result 校验调用结果：验证。
```

## Agent应该包括哪些？

| 模块                  | 更准确的定位    | 修正                                      |
| ------------------- | --------- | --------------------------------------- |
| Model Provider      | 模型接入层     | 负责协议适配、流式输出、重试、结构化输出，不一定增强模型            |
| AgentLoop / Runtime | 执行控制层     | Harness 核心，管理 turn、tool call、终止条件、预算和异常 |
| Tool / Skill / MCP  | 能力层       | Tool 是动作，MCP 是能力接入协议，Skill 是任务方法和流程知识   |
| Context             | 上下文工程层    | 既增强信息，也通过选择、裁剪限制模型看到什么                  |
| Auth / Permission   | 安全治理层     | 你的分类正确，还应包含 sandbox、审批、allow/ask/deny   |
| Memory              | 状态与连续性层   | 不只是增强，还涉及检索、过期、冲突、隐私和可信度                |
| Session             | 生命周期与持久化层 | 重点是消息归属、并发、重连、恢复、幂等，不宜只叫增强              |
| Hook                | 扩展机制      | 它本身不属于增强；插入什么逻辑，才决定作用                   |
| 子 Agent             | 编排机制      | 可以提高并行度和角色分离，但会引入协调、权限和验证问题             |
你还缺少几个重要组成部分：
- **可观测性**：Trace、日志、token、成本、耗时、Tool 输入输出。
- **可靠性控制**：超时、重试、取消、限步、限额、幂等、断点恢复。
- **协议与数据契约**：Schema 校验、结构化输出、错误分类、结果截断。
- **工作流与产物**：Plan、Artifact、Checkpoint、任务状态机。
- **人机协同**：危险操作审批、结果确认、暂停和恢复。
- **离线评估**：Golden Dataset、准确率、Tool 选择率、回归测试、Bad Case 闭环。


## Coding仓库级的harness

```
平台级 Harness
└── Codex / Claude Code 的 Loop、Tool、权限、Session
    └── 仓库级 Harness
        ├── AGENTS.md：行为规则
        ├── ARCHITECTURE.md：知识地图
        ├── feature_list.json：任务状态
        ├── init.sh：初始化
        ├── tests / check scripts：确定性验证
        └── session-handoff.md：跨会话连续性
```

## 为什么需要coding harness

> 平台 Harness 解决“Agent 怎样工作”
> 仓库 Harness 解决“在这个项目里，什么才算做对”


