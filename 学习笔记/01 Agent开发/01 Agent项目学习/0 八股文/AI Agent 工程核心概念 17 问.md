---
tags:
  - 面试
  - AI
  - Agent
  - 八股
---

# AI Agent 工程核心概念 17 问

这份笔记适合面试时快速回答 AI 应用、Agent、RAG、MCP、推理部署、训练框架和 AI Coding 相关问题。

建议回答顺序：

1. 先一句话定义
2. 再讲核心机制
3. 最后落到工程实践、优缺点和风险

## 1. ReAct 范式

### 一句话

ReAct = Reasoning + Acting，是一种让大模型在“思考”和“行动”之间交替进行的 Agent 范式。

### 核心理解

普通问答通常是：

```text
用户问题 -> 模型直接回答
```

ReAct 更像：

```text
用户目标 -> 思考下一步 -> 调用工具/执行动作 -> 观察结果 -> 继续思考 -> 最终回答
```

它的关键不是让模型一直“想”，而是让模型在需要外部信息或外部能力时调用工具，比如搜索、数据库、代码执行、文件读取、浏览器操作等。

### 为什么有用

- 推理过程更可控：模型可以拆分任务，而不是一次性猜答案。
- 能接入外部世界：通过工具获取最新信息、私有数据或执行动作。
- 适合多步任务：比如查资料、写代码、调试、订票、数据分析。
- 便于观察和排错：每一步 action 和 observation 都可以记录。

### 面试标准回答

> ReAct 是一种 Agent 执行范式，它让模型交替进行推理和行动。模型先判断当前任务下一步应该做什么，然后调用工具或访问环境，拿到 observation 后再继续决策。它相比单轮生成更适合复杂任务，因为模型不只依赖参数记忆，而是可以通过工具补充信息、验证假设，并逐步完成目标。

### 工程落地

前端或 AI 应用里，ReAct 常用于：

- 智能客服：先理解问题，再查知识库，再调用订单接口。
- 代码 Agent：先读文件，再定位问题，再修改代码，再跑测试。
- 数据分析 Agent：先生成 SQL，再查询数据库，再解释结果。

### 风险

- 工具调用过多会增加延迟和成本。
- 模型可能选错工具或传错参数。
- 需要权限控制，不能让 Agent 随意执行高危操作。
- 需要 trace，否则出错时很难知道是哪一步错了。

## 2. 提示词工程

### 一句话

提示词工程是通过清晰的任务描述、上下文、约束和输出格式，让模型稳定产出符合预期结果的方法。

### 核心组成

一个高质量 Prompt 通常包含：

1. **角色**：你希望模型以什么身份回答。
2. **任务**：要完成什么。
3. **背景**：业务上下文、目标用户、已有代码或数据。
4. **约束**：不能做什么、必须遵守什么。
5. **输出格式**：表格、JSON、Markdown、步骤、代码等。
6. **验收标准**：什么结果算完成。

### 示例

```text
你是 React + TypeScript 前端工程师。

目标：给订单列表新增状态筛选。

上下文：
- 页面：src/pages/order/List.tsx
- 请求：src/api/order.ts
- 项目使用 React Query

约束：
- 不引入新组件库
- 不修改公共 request 封装
- TypeScript 不允许 any

输出：
先给实现方案、涉及文件和风险点，不要直接写代码。
```

### 面试标准回答

> 我理解提示词工程不是简单地把问题写长，而是把任务拆成模型可执行的输入。好的 Prompt 会明确目标、上下文、边界、输出格式和验收标准。工程里我会把稳定规则沉淀到 system prompt、项目规则或 skill 里，把临时需求放到当前 prompt 里，避免上下文太杂影响模型判断。

### 常见技巧

- 先让模型复述需求，减少理解偏差。
- 复杂任务先让模型给计划，再执行。
- 要求输出结构化结果，方便程序解析。
- 提供正例和反例，比抽象描述更稳定。
- 对代码任务限制修改范围，避免大范围误改。

## 3. 上下文工程

### 一句话

上下文工程是把模型完成任务所需的信息，以正确的结构、顺序、粒度和时机放进上下文窗口。

### 和提示词工程的区别

提示词工程更关注“怎么问”，上下文工程更关注“给什么材料、怎么组织材料、什么时候给”。

比如同样让 AI 修改代码：

- 提示词工程：告诉它目标、约束和输出格式。
- 上下文工程：给它相关文件、接口文档、组件规范、报错日志、历史决策、测试结果。

### 核心问题

上下文工程要解决四件事：

1. **相关性**：只给和任务相关的信息。
2. **完整性**：关键约束不能漏。
3. **优先级**：系统规则、项目规则、用户需求、参考资料要分层。
4. **时效性**：旧信息、错误信息、无关历史要及时清理。

### 工程落地

常见做法：

- RAG 检索相关文档。
- 根据当前文件和光标位置选代码上下文。
- 用 MCP 接入 issue、设计稿、数据库、接口文档。
- 把项目规范沉淀成 rules 或 skills。
- 长任务中定期总结状态，避免上下文污染。

### 面试标准回答

> 上下文工程是 AI 应用稳定性的关键。模型本身只看到上下文窗口里的内容，如果上下文缺失、冲突或噪音太多，输出就容易漂。实际工程中我会做上下文选择、压缩、排序和权限控制，比如优先给当前任务相关文件和接口文档，历史对话只保留结论，不把所有材料无脑塞给模型。

## 4. Chain-of-Thought 思维链提示、效果

### 一句话

Chain-of-Thought，简称 CoT，是通过引导模型进行中间推理来提升复杂推理任务效果的方法。

### 适用场景

CoT 对这些任务更有帮助：

- 数学推理
- 多步逻辑题
- 复杂代码分析
- 多条件决策
- 需要先拆解再回答的问题

对简单事实问答、翻译、摘要等任务，CoT 的收益不一定明显，甚至可能增加成本和延迟。

### 常见方式

```text
请逐步分析这个问题，最后给出结论。
```

或者更适合生产环境：

```text
请先在内部完成必要推理，最终只输出关键依据和结论。
```

### 效果

优点：

- 提升复杂推理准确率。
- 让模型更容易拆解问题。
- 便于发现中间步骤错误。

缺点：

- 输出更长，token 成本更高。
- 中间推理不一定真实反映模型内部过程。
- 在生产场景里不一定适合完整暴露推理链。

### 面试标准回答

> CoT 的核心是让模型显式或隐式地进行多步推理，对数学、逻辑、代码分析这类复杂任务有效。但在工程里我不会无脑要求模型暴露完整思维链，因为这会增加成本，也可能带来安全和可读性问题。更稳的方式是让模型内部推理，最终输出简洁的关键依据、结论和可验证步骤。

## 5. Plan & Execute

### 一句话

Plan & Execute 是先规划、再执行的 Agent 范式，适合目标明确但步骤较多的任务。

### 基本流程

```text
用户目标
-> Planner 拆解任务
-> Executor 按步骤执行
-> 根据结果更新计划
-> 完成后总结
```

### 和 ReAct 的区别

ReAct 是边想边做，强调局部决策和工具反馈。

Plan & Execute 是先整体拆解，再逐步执行，强调全局规划和任务管理。

### 适用场景

- 写一个完整功能。
- 修复跨文件 bug。
- 生成长文档或报告。
- 迁移代码。
- 执行复杂数据分析。

### 面试标准回答

> Plan & Execute 适合多步骤任务。模型先把目标拆成可执行计划，再按步骤调用工具或生成结果。它的优点是任务结构清晰、便于追踪进度；缺点是初始计划可能不准，所以工程里通常需要允许计划动态调整，并在关键节点做验证。

### 工程注意点

- 计划不要太细，否则执行成本高。
- 每一步都要有可验证产物。
- 失败后要能重试、跳过或重新规划。
- 对高风险步骤要有人类确认。

## 6. Reflexion 反思

### 一句话

Reflexion 是让 Agent 根据执行反馈生成“反思文本”，并把反思存入记忆，用于改进下一次尝试的方法。

### 核心机制

传统强化学习通常要更新模型参数，成本很高。

Reflexion 不更新参数，而是通过语言反馈改进后续行为：

```text
执行任务 -> 得到成功/失败反馈 -> 总结失败原因和改进策略 -> 存入记忆 -> 下次执行时参考
```

### 示例

代码 Agent 第一次提交失败：

```text
测试失败原因：没有处理空数组。
下次遇到列表渲染逻辑时，必须补充空状态测试。
```

下一轮再做类似任务时，Agent 会把这条反思作为经验使用。

### 面试标准回答

> Reflexion 可以理解成 Agent 的语言化复盘机制。它不通过训练更新权重，而是把失败原因、环境反馈和改进策略写成文本记忆，让下一次尝试时参考。它适合代码修复、游戏任务、多轮工具调用等需要 trial-and-error 的场景。

### 风险

- 反思本身可能是错的。
- 记忆太多会污染上下文。
- 需要区分短期任务记忆和长期经验。
- 最好和测试、评分器、人类反馈结合使用。

## 7. RAG 介绍、使用

### 一句话

RAG = Retrieval-Augmented Generation，检索增强生成，是在模型回答前先检索外部知识，再把相关内容作为上下文交给模型生成答案。

### 为什么需要 RAG

大模型参数里有知识，但有几个问题：

- 训练数据可能过时。
- 不知道企业私有文档。
- 容易编造不存在的事实。
- 回答缺少来源依据。

RAG 通过外部知识库补足这些问题。

### 基本流程

```text
文档收集
-> 文档切分 chunk
-> 向量化 embedding
-> 存入向量数据库
-> 用户提问
-> 检索相关 chunk
-> 可选 rerank
-> 拼接上下文
-> 模型生成答案
```

### 适用场景

- 企业知识库问答。
- 文档问答。
- 法务、客服、售前知识检索。
- 需要引用来源的问答。
- 需要接入最新业务数据的 AI 应用。

### 面试标准回答

> RAG 的核心是把外部知识检索结果作为模型上下文，让模型基于资料回答，而不是只依赖参数记忆。它常见链路包括文档切分、向量化、召回、重排、上下文拼接和生成。RAG 可以降低幻觉、增强时效性和私有知识能力，但它不能完全消除幻觉，因为检索可能不准，模型也可能误读资料。

### 工程难点

- chunk 太大召回不准，太小语义不完整。
- 只用向量检索可能漏掉关键词精确匹配。
- TopK 过多会引入噪音。
- 需要处理权限，不同用户不能看到不该看的文档。
- 要做引用和答案溯源。

### 优化方向

- Hybrid Search：向量检索 + 关键词检索。
- Rerank：对召回结果重新排序。
- Query Rewrite：改写用户问题，提高召回率。
- Metadata Filter：按文档类型、时间、权限过滤。
- Answer Grounding：要求答案必须基于检索片段。

## 8. 简单介绍一下 LangChain

### 一句话

LangChain 是一个用于构建 LLM 应用和 Agent 的开发框架，帮助开发者把模型、Prompt、工具、检索、记忆、工作流和可观测性连接起来。

### 主要能力

- Model：统一接入不同模型提供商。
- Prompt Template：管理提示词模板。
- Output Parser：把模型输出解析成结构化数据。
- Retriever：接入向量库和文档检索。
- Tool：把外部 API 或函数暴露给模型。
- Agent：让模型根据目标选择工具并执行。
- LangGraph：更适合复杂、可控、状态化 Agent 编排。
- LangSmith：用于 tracing、debug、evaluation 和监控。

### 面试标准回答

> LangChain 可以理解成 LLM 应用开发框架，它把模型调用、提示词、工具、RAG、Agent 和观测能力做了抽象。早期 LangChain 更偏 chain 组合，现在复杂 Agent 更常配合 LangGraph 做状态机和流程编排，生产调试和评估可以接 LangSmith。

### 什么时候适合用

适合：

- 快速搭建 RAG 或 Agent 原型。
- 需要接多种模型、向量库和工具。
- 需要 tracing 和评估体系。

不一定适合：

- 只是简单调用一次模型 API。
- 团队想要完全控制底层流程。
- 对依赖体积、抽象层和性能非常敏感。

## 9. MCP

### 一句话

MCP = Model Context Protocol，是一种让 AI 应用标准化连接外部工具、数据源和工作流的开放协议。

### 解决什么问题

没有 MCP 时，每个 AI 应用接每个工具都要写定制集成：

```text
N 个 AI 应用 x M 个工具 = N*M 套适配
```

MCP 希望把连接方式标准化：

```text
AI 应用作为 MCP Client
外部能力作为 MCP Server
两者按协议通信
```

### 核心对象

- Host：用户实际使用的 AI 应用，比如 IDE、聊天应用、Agent 平台。
- Client：Host 内部连接 MCP Server 的客户端。
- Server：暴露工具、资源或提示词的服务。
- Tools：可执行动作，比如查数据库、发请求、搜索。
- Resources：可读取上下文，比如文件、文档、表结构。
- Prompts：可复用的提示词模板或工作流入口。

### 面试标准回答

> MCP 可以理解成 AI 应用连接外部世界的标准接口。它让工具、数据源和工作流以 MCP Server 的形式暴露出来，AI 应用通过 MCP Client 统一访问。它的价值是降低集成成本、增强互操作性，让 Agent 不只依赖当前对话和模型参数。

### 工程风险

- 权限边界必须清楚，尤其是文件、数据库、命令执行。
- MCP Server 返回的内容也可能包含 prompt injection。
- 工具调用要有审计日志。
- 高风险动作需要用户确认。

## 10. Skill

### 一句话

Skill 是给 Agent 使用的一套任务级能力包，通常包含说明、流程、约束、示例、脚本或资源，用来指导 Agent 稳定完成某类任务。

### Tool 和 Skill 的区别

- Tool：一个具体动作，例如搜索网页、读文件、执行 SQL。
- Skill：完成某类任务的方法论，例如“如何分析面试音频”“如何生成 PPT”“如何修复 CI”。

简单说：

```text
Tool = 能力按钮
Skill = 操作手册 + 可复用资源 + 任务流程
```

### 为什么需要 Skill

很多复杂任务不是调用一次工具就能完成，而是需要固定流程：

```text
读取输入 -> 判断类型 -> 选择工具 -> 校验结果 -> 生成产物 -> 复核
```

Skill 可以把这些 SOP 固化下来，减少每次都重新写长 Prompt。

### 面试标准回答

> Skill 更像 Agent 的程序性知识封装。它不是单个 API，而是告诉 Agent 在特定场景下应该按什么流程做事、用哪些工具、遵守哪些约束、产出什么格式。相比 Prompt，Skill 更稳定、可复用，也更适合团队沉淀工程规范。

### 风险

- Skill 内容过时会导致 Agent 按旧流程做事。
- 第三方 Skill 可能包含不安全脚本或恶意指令。
- Skill 太多或触发条件不清，会造成误触发。

## 11. AI 推理加速：vLLM

### 一句话

vLLM 是一个高吞吐、内存高效的大模型推理和服务框架，常用于部署开源 LLM 的在线推理服务。

### 它解决什么问题

LLM 推理的瓶颈通常在：

- KV Cache 占用显存大。
- 请求长度不一，batch 难做。
- 并发高时吞吐不足。
- 流式输出和调度复杂。

vLLM 通过高效的 KV Cache 管理、连续批处理等机制提升吞吐和显存利用率。

### 常见能力

- OpenAI-compatible API Server。
- 流式输出。
- 连续批处理。
- Prefix Cache。
- 张量并行、流水线并行等分布式推理能力。
- 支持 Hugging Face 模型生态。

### 面试标准回答

> vLLM 是偏推理服务侧的框架，目标是提高大模型在线服务的吞吐和显存效率。它适合部署开源模型，对外提供类似 OpenAI API 的接口。相比直接用 Transformers 起服务，vLLM 更关注高并发请求调度、KV Cache 管理、流式输出和分布式推理。

### 和 DeepSpeed 的区别

- vLLM：主要用于推理服务。
- DeepSpeed：主要用于训练优化，也有推理能力，但面试里更常把它作为训练框架讲。

## 12. 训练框架：DeepSpeed

### 一句话

DeepSpeed 是微软开源的深度学习优化库，主要用于大模型分布式训练，核心价值是降低显存压力、提升训练规模和效率。

### 核心能力

最常被问的是 ZeRO：

- ZeRO-1：切分 optimizer states。
- ZeRO-2：进一步切分 gradients。
- ZeRO-3：进一步切分 model parameters。

简单理解：

```text
原本每张卡都存完整训练状态
-> ZeRO 把这些状态切分到多张卡
-> 单卡显存压力下降
-> 可以训练更大的模型
```

### 其他能力

- 混合精度训练。
- 梯度累积。
- Activation Checkpointing。
- 多机多卡训练。
- Offload 到 CPU/NVMe。

### 面试标准回答

> DeepSpeed 是大模型训练优化框架，核心是通过 ZeRO 等技术减少数据并行中的冗余显存占用。普通数据并行下，每张 GPU 都保存完整参数、梯度和优化器状态，显存浪费很大；ZeRO 会把这些状态分片存储，从而让多卡训练更大模型成为可能。

### 常见追问

**DeepSpeed 和 PyTorch DDP 的关系？**

DDP 是基础分布式数据并行能力，DeepSpeed 在此基础上提供更强的显存优化、训练配置和大模型训练能力。

**DeepSpeed 和 LoRA 的关系？**

LoRA 是参数高效微调方法，DeepSpeed 是训练优化框架，两者可以结合使用。

## 13. 模型部署：Hugging Face

### 一句话

Hugging Face 是模型生态和部署平台，提供模型托管、数据集、Transformers 库、推理 API、Inference Endpoints、TGI 等能力。

### 常见部署方式

1. **本地部署**

   用 `transformers` 或推理框架在自己的机器上加载模型。

2. **Inference Providers**

   使用 Hugging Face 集成的推理提供商调用模型，适合快速试用。

3. **Inference Endpoints**

   Hugging Face 提供的托管生产部署服务，支持专用、自动扩缩容的推理端点。

4. **TGI / vLLM**

   使用专门的大模型 serving 框架部署到自己的服务器或云环境。

### 面试标准回答

> Hugging Face 不只是模型下载网站，它更像 AI 模型生态平台。开发者可以在 Hub 上找模型和数据集，用 Transformers 加载模型，也可以通过 Inference Providers 或 Inference Endpoints 做推理部署。生产场景需要关注模型大小、显存、延迟、吞吐、扩缩容、鉴权和监控。

### 部署关注点

- 模型格式：PyTorch、Safetensors、GGUF 等。
- 推理框架：Transformers、TGI、vLLM、llama.cpp。
- 硬件：GPU 型号、显存、并发量。
- 性能：首 token 延迟、吞吐、最大上下文。
- 成本：GPU 租用、空闲资源、自动扩缩容。
- 安全：Token、私有模型、访问权限。

## 14. 可观测性：LangSmith

### 一句话

LangSmith 是 LangChain 生态里的 LLM 应用可观测性和评估平台，用于 tracing、debug、评估、监控 Agent 和 RAG 应用。

### 为什么需要 LLM 可观测性

传统后端接口失败通常有明确异常，但 LLM 应用的问题更隐蔽：

- 模型回答错但接口是 200。
- RAG 检索到了错误文档。
- Agent 调错了工具。
- Prompt 改动导致效果变差。
- 成本和延迟突然升高。

所以需要记录完整执行链路。

### LangSmith 能看什么

- 每次模型调用的输入输出。
- Prompt、模型、参数、token、耗时、成本。
- Retriever 返回了哪些文档。
- Agent 调用了哪些工具。
- 哪一步失败或产生异常。
- 数据集评估和回归测试结果。

### 面试标准回答

> LangSmith 主要解决 LLM 应用不可观测的问题。它可以把一次 Agent 或 RAG 请求拆成完整 trace，看到模型输入输出、检索结果、工具调用、耗时和成本。这样线上出现幻觉、慢请求或工具调用错误时，不是只看最终回答，而是能定位是哪一步出了问题。

### 类似工具

- LangSmith
- Arize Phoenix
- Langfuse
- Helicone
- OpenTelemetry + 自建日志

## 15. 如何降低 AI 幻觉

### 一句话

降低幻觉的核心是减少模型“无依据猜测”的空间，并增加事实来源、约束、验证和拒答机制。

### 幻觉来源

常见原因：

- 模型参数知识过时或不完整。
- Prompt 要求必须回答，模型倾向于猜。
- 上下文缺失或有冲突。
- RAG 检索结果不相关。
- 输出没有结构约束。
- 缺少验证和人工审核。

### 工程手段

1. **RAG grounding**

   让模型基于检索资料回答，并要求引用来源。

2. **明确拒答策略**

   没有依据时回答“不确定”或“资料不足”。

3. **结构化输出**

   用 JSON Schema、枚举、字段约束减少自由发挥。

4. **工具校验**

   数字、日期、库存、订单状态等用 API 或数据库确认。

5. **多阶段生成**

   先检索，再生成，再校验。

6. **评估集**

   建立高频问题、边界问题和反例问题，做回归测试。

7. **可观测性**

   记录 prompt、上下文、检索结果和最终答案，方便定位。

### 面试标准回答

> 幻觉不能只靠一句“不要胡说”解决。工程上我会从输入、生成和输出三层控制：输入侧用 RAG 和工具补充可信上下文；生成侧要求模型基于资料回答，不确定就拒答；输出侧用结构化约束、事实校验、引用来源和评估集回归。对于高风险场景，还要有人审或规则兜底。

### 注意

RAG 能降低幻觉，但不能完全消除幻觉。因为检索可能召回错误材料，模型也可能错误理解材料。

## 16. Transformer 架构

### 一句话

Transformer 是基于注意力机制的神经网络架构，核心是通过 self-attention 建模序列中不同 token 之间的关系。

### 为什么重要

在 Transformer 之前，序列建模常用 RNN、LSTM 或 CNN。

Transformer 的优势是：

- 可以并行处理序列。
- 更容易建模长距离依赖。
- 扩展性强，适合大规模预训练。
- 成为现代大语言模型的基础架构。

### 核心组件

1. **Token Embedding**

   把 token 转成向量。

2. **Positional Encoding / Position Embedding**

   补充位置信息，因为 self-attention 本身不天然感知顺序。

3. **Self-Attention**

   让每个 token 根据 Query、Key、Value 计算和其他 token 的关联。

4. **Multi-Head Attention**

   多个注意力头从不同子空间学习关系。

5. **Feed Forward Network**

   对每个位置做非线性变换。

6. **Residual Connection + LayerNorm**

   稳定训练，缓解深层网络梯度问题。

### Encoder 和 Decoder

- Encoder：适合理解任务，比如 BERT。
- Decoder：适合生成任务，比如 GPT。
- Encoder-Decoder：适合翻译、摘要等输入输出转换任务，比如 T5。

### 面试标准回答

> Transformer 的核心是 self-attention。每个 token 会生成 Q、K、V，通过 Q 和 K 计算注意力权重，再对 V 加权求和，从而获得和上下文相关的表示。相比 RNN，Transformer 可以并行计算，也更适合大规模训练。现代 LLM 大多基于 decoder-only Transformer。

### 常见追问

**为什么需要位置编码？**

Self-attention 本身只看 token 间关系，不知道顺序，所以需要额外注入位置信息。

**Attention 的复杂度？**

标准 self-attention 对序列长度是 O(n^2)，长上下文会带来明显计算和显存压力。

## 17. Vibe Coding 和 Spec Coding

### 一句话

Vibe Coding 更偏“和 AI 边聊边写、快速试错”，Spec Coding 更偏“先写清规格、验收和约束，再让 AI 实现”。

### Vibe Coding

特点：

- 快速表达想法。
- 让 AI 直接生成原型。
- 边看效果边调整。
- 适合探索、Demo、低风险页面、小工具。

优点：

- 速度快。
- 适合灵感驱动和原型验证。
- 对非技术用户也友好。

风险：

- 容易堆出不可维护代码。
- 需求和边界不清。
- 容易缺测试、缺异常处理。
- AI 可能绕过项目已有架构。

### Spec Coding

特点：

- 先写需求规格。
- 明确数据结构、接口、状态、边界、验收标准。
- 再让 AI 按 spec 实现。
- 适合生产功能、复杂业务、团队协作。

优点：

- 可控性强。
- 更容易测试和评审。
- 适合多人协作。
- AI 输出更稳定。

成本：

- 前期设计更重。
- 不适合特别早期、方向还不确定的想法。

### 面试标准回答

> Vibe Coding 和 Spec Coding 不是对立的。我会在探索阶段用 Vibe Coding 快速验证想法，但进入生产实现前会切到 Spec Coding，把需求、接口、状态、权限、异常、测试和验收标准写清楚。简单说，Vibe Coding 适合找方向，Spec Coding 适合交付。

### 工程实践

推荐流程：

```text
Vibe Coding 快速原型
-> 人工确认方向
-> Spec Coding 固化需求
-> AI 分步实现
-> 测试和 Review
-> 文档沉淀
```

这样既保留 AI 的速度，又不会把不稳定原型直接推向生产。

## 总结：面试压缩版

如果面试官让你整体讲 AI Agent 工程，可以这样回答：

> 我会把 AI 应用分成模型、上下文、工具、执行策略和观测几层。提示词工程解决怎么给指令，上下文工程解决给什么信息，RAG 解决外部知识，MCP 解决工具和数据源标准化连接，Skill 解决可复用任务流程。Agent 执行上常见 ReAct、Plan & Execute 和 Reflexion。部署侧 vLLM 更偏高吞吐推理，DeepSpeed 更偏大模型训练优化，Hugging Face 提供模型生态和部署能力，LangSmith 用来做可观测性和评估。真正落地时，重点不是堆概念，而是控制上下文、权限、成本、延迟、幻觉和可验证性。

## 参考资料

- [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629)
- [Chain-of-Thought Prompting Elicits Reasoning in Large Language Models](https://arxiv.org/abs/2201.11903)
- [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401)
- [Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366)
- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [OpenAI Prompt Engineering Best Practices](https://help.openai.com/en/articles/6654000-best-practices-for-prompt-engineering-with-the-openai-api)
- [Model Context Protocol Documentation](https://modelcontextprotocol.io/docs/getting-started/intro)
- [LangChain Documentation](https://docs.langchain.com/)
- [vLLM Documentation](https://docs.vllm.ai/)
- [DeepSpeed Documentation](https://www.deepspeed.ai/)
- [Hugging Face Inference Endpoints](https://huggingface.co/docs/inference-endpoints/en/index)
- [LangSmith Observability](https://docs.langchain.com/langsmith/observability)
- [Anthropic Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)
