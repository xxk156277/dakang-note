
## Memory and Skills｜记忆与技能
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-01.jpg]]

How agents improve without starting over.

智能体如何在不从头开始的情况下改进。

Carnegie Mellon University · Language Technologies Institute · Daniel Fried · 11-768: AI Agents.

卡内基梅隆大学 · 语言技术研究所 · Daniel Fried · 11-768《AI Agents》。

本页总结：本讲讨论智能体如何把任务经历沉淀为可复用的记忆与技能。

### Shared task structure｜共享的任务结构

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-02.jpg]]

**Shared search procedure / Task-specific finish.** Task 1: “Add Sony headphones to my wish list”: goto store → find search box → fill("sony headphones") → click Search → open Sony result → Add to Wish List.

**共享搜索流程／任务特有的收尾。**任务 1：“将索尼耳机加入我的愿望清单”：进入商店 → 找到搜索框 → 填入“sony headphones” → 点击搜索 → 打开索尼商品结果 → 加入愿望清单。

Task 2: “Find the wireless keyboard price range”: goto store → find search box → fill("wireless keyboards") → click Search → read result prices → report min–max.

任务 2：“找出无线键盘的价格范围”：进入商店 → 找到搜索框 → 填入“wireless keyboards” → 点击搜索 → 读取结果价格 → 报告最低价到最高价。

Lots of structure recurs in agent tasks.

智能体任务中有大量重复的结构。

**Today’s questions.** Representation: Should the shared structure be text or code? Induction: How can the agent induce it from experience? Lifecycle: When should a skill be retrieved, checked, revised, or forgotten?

**今天的问题。**表示形式：共享结构应写成文本还是代码？归纳：智能体怎样从经历中归纳出它？生命周期：何时检索、检查、修订或遗忘一项技能？

本页总结：两个购物任务共享搜索步骤，但后续动作不同；课程围绕表示、归纳与生命周期展开。

### Methods of updating the agent｜更新智能体的方法

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-03.jpg]]

**Context window (last lecture).** Pros: high fidelity to what happened. Cons: costly, noisy, does not decide what matters.

**上下文窗口（上一讲）。**优点：能较完整地保留发生过的事。缺点：成本高、噪声多，也不会自行判断什么重要。

**External artifacts (this lecture).** Pros: inspectable, editable, retrievable, portable. Cons: must be induced, selected, and maintained.

**外部产物（本讲）。**优点：可检查、可编辑、可检索、可迁移。缺点：需要归纳、筛选和维护。

**Model weights (SFT lecture).** Pros: faster inference, broad behavior change. Cons: slower updates, opaque, model-specific.

**模型权重（SFT 课程）。**优点：推理更快，可广泛改变行为。缺点：更新较慢、不透明、依赖特定模型。

What experience is worth turning into an external artifact?

哪些经历值得转化为外部产物？

本页总结：课程比较了把经验保存在上下文、外部产物和模型权重中的利弊，并把焦点放在外部产物的选择上。

### Types of experience｜经验的类型

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-04.jpg]]

**Episode.** A full trace, every observation and action. Useful if the exact product, prices, or sequence will matter again.

**完整经历。**包含每一次观察和动作的完整轨迹。如果以后仍需用到确切商品、价格或操作顺序，就有价值。

**Fact.** “This store shows prices only on the product page.” Useful if the fact recurs in future tasks, or can be updated.

**事实。**“这家商店只在商品详情页显示价格。”如果这个事实会在后续任务中反复用到，或者可以持续更新，就有价值。

**Skill.** fill the search box → click search → open a result. Useful if later tasks will repeat the same pattern.

**技能。**填写搜索框 → 点击搜索 → 打开一条结果。如果后续任务会重复同一模式，就有价值。

本页总结：完整经历保留具体过程，事实保留可复用的信息，技能保留可复用的行动模式。

### Memory versus skill｜记忆与技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-05.jpg]]

**Memory:** saved from the agent’s own interaction; e.g., a previous product purchased.

**记忆：**从智能体自身交互中保存的内容，例如此前购买过的商品。

**Skill:** reusable knowledge about how to act. Code, text, or both; e.g., a release checklist a person wrote.

**技能：**关于如何行动的可复用知识，可以是代码、文本或两者兼有，例如人工编写的发布清单。

**Induced skill:** e.g., a skill the agent induced from its own successful searches.

**归纳出的技能：**例如智能体从自己成功的搜索经历中归纳出的技能，处在“记忆”和“技能”的交集。

本页总结：记忆按来源界定，技能按用途界定；智能体从自身经历归纳出的技能同时属于两者。

### Skill creation pathways｜技能创建路径

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-06.jpg]]

**Skills as instructions.** Author: a person or organization. Source: existing expertise, policy, documentation. Strength: known intent and provenance. Main burden: expert time to write and maintain.

**作为指令的技能。**作者是个人或组织；来源是现有专业知识、政策和文档；优势是意图和出处明确；主要负担是专家编写和维护所需的时间。

**Skills as learning.** Author: the agent. Source: its own episodes and outcomes. Strength: works where the skill must be discovered. Main burden: judging outcomes, verification, curation.

**作为学习结果的技能。**作者是智能体；来源是自身经历和结果；优势是能够发现尚未预先写出的技能；主要负担是结果判断、验证与筛选。

本页总结：人工编写与智能体归纳各有适用场景，前者依靠已有知识，后者依靠交互与结果反馈。

## Authored skills｜人工编写的技能
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-07.jpg]]

Authored skills.

人工编写的技能。

本页总结：本节开始讨论由人预先编写的技能。

### What is a skill?｜什么是技能？

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-08.jpg]]

**The same request, typed into every pull-request conversation:** “Please check this Python code using: Black formatting with 88-char line limit; Ruff linting with our custom rules; type hints for all public APIs; Google-style docstrings; Pytest for all new functions.”

**每次拉取请求对话都输入同一要求：**“请按以下要求检查 Python 代码：Black 格式化，行宽限制 88 字符；按我们的自定义规则运行 Ruff；所有公开 API 都要有类型标注；使用 Google 风格文档字符串；所有新增函数都要有 Pytest 测试。”

When you want to do something repeatedly following a fixed spec, e.g. adding tests, reviewing pull requests, upgrading dependencies.

当你需要反复按固定规范做某事时，例如添加测试、审查拉取请求、升级依赖，就适合使用技能。

Here a person wrote it. Later in the lecture the agent is asked to notice the repetition and write the skill itself.

这里的技能由人编写；后面会讨论让智能体发现重复模式并自己编写技能。

Implemented using a collection of files: documentation, scripts, and resources that provide guidance and automation.

技能由一组文件实现，包括提供指导和自动化能力的文档、脚本与资源。

Source on slide: OpenHands · Michelini & Neubig, “How to Create Effective Agent Skills”, 2026.

课件所列来源：OpenHands · Michelini 与 Neubig，《How to Create Effective Agent Skills》，2026。这里保留课件引文，未独立核验链接内容。

本页总结：技能把反复输入的固定规范封装成由文件组成、可再次调用的指导与自动化。

### Example of an authored skill｜人工编写的技能示例

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-09.jpg]]

**Package:** `python-review/` contains required `SKILL.md` (instructions + metadata), optional `scripts/` (executable code), `references/` (documentation), and `assets/` (templates, resources).

**技能包：**`python-review/` 包含必需的 `SKILL.md`（指令与元数据），以及可选的 `scripts/`（可执行代码）、`references/`（文档）和 `assets/`（模板与资源）。

**SKILL.md:** `name: python-review`; its description says it should be used for requests such as “review Python code”, “check Python style”, and “lint Python”, or when code quality is mentioned. Triggers include `python review`, `code review`, and `lint python`. Its body begins “# Python Code Review” and “Review Python code using company standards…”.

**SKILL.md：**名称为 `python-review`；描述规定在“审查 Python 代码”“检查 Python 风格”“对 Python 做 lint”或提到代码质量时使用；触发词包括 `python review`、`code review`、`lint python`。正文从“Python Code Review”和“按照公司标准审查 Python 代码……”开始。

下面保留课件展示的技能包结构；中文说明已在上一组段落中给出，未改写示例内容。

```text
python-review/
├── SKILL.md          # Required: instructions + metadata
├── scripts/          # Optional: executable code
├── references/       # Optional: documentation
└── assets/           # Optional: templates, resources
```

```yaml
---
name: python-review
description: This skill should be used when the user asks to
  "review Python code", "check Python style", "lint Python",
  or mentions code quality.
triggers:
  - python review
  - code review
  - lint python
---
# Python Code Review
Review Python code using company standards...
```

**Level 1:** SKILL.md metadata (YAML) — always loaded. **Level 2:** SKILL.md body (Markdown) — loaded when the agent triggers the skill. **Level 3:** bundled files (text, scripts, data) — loaded when the agent reads the files.

**第 1 层：**`SKILL.md` 元数据（YAML），始终加载。**第 2 层：**`SKILL.md` 正文（Markdown），触发技能时加载。**第 3 层：**随附文件（文本、脚本、数据），智能体读取时才加载。

Progressive disclosure: names and descriptions load up front; the rest is read only when the agent calls for it.

渐进式披露：先加载名称和描述，其他内容只在智能体需要时读取。

Sources on slide: OpenHands, “How to Create Effective Agent Skills”; Anthropic, “Equipping agents for the real world with Agent Skills”; AgentSkills specification.

课件所列来源：OpenHands、Anthropic 的相关文章，以及 AgentSkills 规范；此处保留出处名称，未独立核验链接内容。

本页总结：技能包用元数据、正文和附加文件分层组织，以按需加载降低上下文开销。

### Progressive Disclosure: Indexing skills｜渐进式披露：建立技能索引

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-10.jpg]]

**System prompt (abridged):** “Before replying, scan the skills below. If a skill matches or is even partially relevant to your task, you MUST load it with `skill_view(name)` and follow its instructions. … Only proceed without loading a skill if genuinely none are relevant.”

**系统提示词（节选）：**“回答前扫描下列技能。如果某项技能与任务匹配，甚至只是部分相关，就必须用 `skill_view(name)` 加载并遵循它的指令。……只有确实没有相关技能时，才可以不加载技能继续执行。”

**Available skills:** `code-quality/python-review` is described with Python review, style, lint, and code-quality triggers. Under `workflow`, `submit-task` says to invoke it before submitting a completed solution; `release-notes` is also listed.

**可用技能：**`code-quality/python-review` 的描述包含 Python 审查、风格、lint 和代码质量等触发条件。`workflow` 下的 `submit-task` 要求在提交已完成的方案前调用；列表中还有 `release-notes`。

下面保留课件中的提示词片段；中文译意已在上面对应说明，示例不是对所有智能体系统的通用规定。

```text
## Skills
Before replying, scan the skills below. If a skill matches or is even
partially relevant to your task, you MUST load it with skill_view(name)
and follow its instructions. …

<available_skills>
  code-quality:
    - python-review: This skill should be used when the user asks to
      "review Python code", "check Python style", "lint Python", or
      mentions code quality.
  workflow:
    - submit-task: When the task is complete, take the required steps to
      submit the solution. DO NOT submit without invoking this skill.
    - release-notes: …
</available_skills>

Only proceed without loading a skill if genuinely none are relevant.
```

Source on slide: abridged from HermesAgent · `agent/prompt_builder.py` (MIT).

课件所列来源：HermesAgent 的 `agent/prompt_builder.py`（MIT），这里展示的是删节版本。

本页总结：技能索引把名称和简短描述放入系统提示词，供智能体决定何时加载完整技能。

### Progressive Disclosure: loading skills with tools｜渐进式披露：用工具加载技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-11.jpg]]

**Turn 1 — System Prompt:** the index of skills: names and descriptions only; ≈3k tokens in Hermes.

**第 1 步——系统提示词：**只有技能名称与描述的索引；在 Hermes 中约占 3k tokens。

**Turn 2 — `skill_view('python-review')`:** the `SKILL.md` body enters as a tool result containing the review steps; once. Assignment 1 uses `invoke_skill`.

**第 2 步——`skill_view('python-review')`：**`SKILL.md` 正文作为工具结果进入上下文，包含审查步骤；只加载一次。课程作业 1 使用 `invoke_skill`。

**Turn 3 — terminal `python scripts/run_checks.py src/`:** only the script’s output, such as Black and Ruff findings, enters; the code itself never enters.

**第 3 步——终端执行 `python scripts/run_checks.py src/`：**进入上下文的是脚本输出，例如 Black 和 Ruff 的检查结果；脚本代码本身不会进入。

**Turn 4 — `skill_view('python-review', 'references/docstring-style.md')`:** the docstring rules enter only when the model requests them.

**第 4 步——读取 `references/docstring-style.md`：**只有模型主动请求时，文档字符串规则才进入上下文。

Sources on slide: HermesAgent · `tools/skills_tool.py`; Assignment 1 · §1.4 Load skills; Anthropic, Agent Skills.

课件所列来源：HermesAgent 的 `tools/skills_tool.py`、课程作业 1 的 §1.4，以及 Anthropic Agent Skills。

本页总结：工具调用让技能正文、脚本输出和附加规则在需要时分批进入上下文。

### Measuring improvements from skills｜衡量技能带来的改进

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-12.jpg]]

**SkillsBench:** 87 real-work tasks across 8 domains. Curated task–skill pairs: humans choose the skill bundle supplied with each task. Main experiment: no skills vs. curated skills; 18 model–harness configurations × 87 tasks.

**SkillsBench：**覆盖 8 个领域的 87 个真实工作任务。人工整理任务与技能配对，为每个任务选择提供的技能包。主实验比较“不提供技能”和“提供人工筛选技能”；共 18 种模型与运行框架配置 × 87 个任务。

**Figure labels:** Phase 1, Benchmark Construction → Phase 2, Quality Filtering → Phase 3, Evaluation. The figure shows skill collection and deduplication, automated and human review, task setup, agent execution, and pass/fail verification. It lists 2,014,000 unique skills, 142 contributors, 400 tasks before filtering, and 9,396 trajectories in evaluation.

**图示标签：**阶段 1“基准构建”→ 阶段 2“质量筛选”→ 阶段 3“评估”。图中依次呈现技能收集与去重、自动和人工审核、任务设置、智能体执行、通过／失败验证；还标出 2,014,000 项去重后技能、142 位贡献者、筛选前 400 个任务和评估中的 9,396 条轨迹。图内其他微小标签以原图为准。

Source on slide: SkillsBench · arXiv 2602.12670.

课件所列来源：SkillsBench · arXiv 2602.12670。

本页总结：SkillsBench 用人工筛选的任务与技能配对，比较多个模型和运行框架在有无技能时的表现。

### Gains and limits of human-authored skills｜人工编写技能的收益与局限

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-13.jpg]]

Skills raise the average pass rate from 33.9% to 50.5%.

在课件所述实验中，技能使平均通过率从 33.9% 提高到 50.5%。

Focused skills correlate with larger gains. Tasks with 1–3 skills improve more than tasks with ≥4 skills; shorter `SKILL.md` groups also show larger gains.

聚焦的技能与更大的收益相关。提供 1–3 项技能的任务，改进幅度大于提供 ≥4 项技能的任务；较短的 `SKILL.md` 分组也表现出更大的收益。

Skills still hurt on 13 of 87 tasks. A skill can displace a better default strategy.

技能仍使 87 个任务中的 13 个表现变差；某项技能可能挤掉更好的默认策略。

**Figure:** Resolution Rate across different model–harness configurations, with no-skill and skill conditions; individual bars and error bars are shown in the original figure.

**图示：**不同模型与运行框架配置的任务解决率，比较无技能与有技能条件；各组柱形和误差线见原图。

Source on slide: SkillsBench · arXiv 2602.12670.

课件所列来源：SkillsBench · arXiv 2602.12670。

本页总结：人工技能提高了平均通过率，但收益依赖任务和技能数量，并非对所有任务都有效。

### Sources of skill packages｜技能包的来源

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-14.jpg]]

**Bundled:** ships with the harness as part of its default set.

**内置：**作为运行框架默认配置的一部分随框架提供。

**Installed or written:** a person writes one for their own work, checks it into the repository under `.agents/skills/`, or installs it from another repository or a registry.

**安装或自行编写：**个人为自己的工作编写技能，提交到仓库的 `.agents/skills/` 目录，或从其他仓库、注册表安装。

**Created by the agent:** the agent writes the same package itself. Hermes has a `skill_manage` tool for creating, patching, or deleting; OpenHands has a `/skill-creator` command to draft a skill from a completed workflow. A person can review either before release.

**智能体创建：**智能体自行编写同类技能包。Hermes 提供可创建、修补或删除技能的 `skill_manage` 工具；OpenHands 提供 `/skill-creator` 命令，可根据刚完成的工作流程起草技能。两种方式都可以在发布前由人审查。

OpenHands’ advice: do not write a skill from scratch; create it just after the agent finishes a workflow you want to repeat, then test it a few times.

OpenHands 的建议是：不要凭空编写技能；在智能体完成你希望重复的流程后立即创建技能，再测试几次。

Sources on slide: HermesAgent skills documentation; OpenHands, “How to Create Effective Agent Skills”.

课件所列来源：HermesAgent 技能文档；OpenHands《How to Create Effective Agent Skills》。

本页总结：技能包可以内置、由人安装或编写，也可以由智能体在完成流程后起草。

### Case study: maintaining a code-review skill｜案例：维护代码审查技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-15.jpg]]

OpenHands runs a review skill of the `python-review` kind on every pull request in its own repositories.

OpenHands 在自己的仓库中，对每个拉取请求运行类似 `python-review` 的审查技能。

**Maintain:** review skill → log each run → score each run → find recurring failures → patch `SKILL.md`.

**维护流程：**运行审查技能 → 记录每次运行 → 为每次运行评分 → 找到重复出现的失败 → 修订 `SKILL.md`。

Evaluate the outputs. After each PR merges, a model judge counts how many of the agent’s suggestions the humans kept.

评估输出：每个 PR 合并后，用模型评判者统计人工保留了多少条智能体建议。

Have a model analyze failures. It reads run notes and identifies recurring issues: ignoring repository conventions (~15%) and approving PRs with a critical flaw (~10%).

让模型分析失败：读取运行记录，找出重复问题，例如忽略仓库惯例（约 15%）以及批准存在严重缺陷的 PR（约 10%）。

Update `SKILL.md`. The same model drafts two changes: request changes whenever a critical issue is found, and check a suggestion against the repository before posting it.

更新 `SKILL.md`：同一模型起草两项修改——发现严重问题时要求修改；发布建议前先对照仓库检查。

Source on slide: OpenHands · Michelini & Neubig, “How to Create Effective Agent Skills”, 2026.

课件所列来源：OpenHands · Michelini 与 Neubig，《How to Create Effective Agent Skills》，2026。

本页总结：案例展示了通过记录、评分、归纳重复失败并修改技能文件来维护代码审查技能。

## Memories: facts, lessons, and episodes｜记忆：事实、经验教训与完整经历
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-16.jpg]]

Memories: facts, lessons, and episodes.

记忆：事实、经验教训与完整经历。

本页总结：本节转向智能体外部记忆的内容与管理。

### Managing an external memory｜管理外部记忆

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-17.jpg]]

**MemGPT figure:** “LLM Finite Context Window (e.g. 8k tokens)” contains System Instructions, Working Context, FIFO Queue, and Output Buffer. Archival Storage and Recall Storage sit outside the context window; a Function Executor and Queue Manager connect them to the working context.

**MemGPT 图示：**“LLM 有限上下文窗口（例如 8k tokens）”包含系统指令、工作上下文、先进先出队列和输出缓冲区。归档存储与召回存储位于上下文窗口之外，由函数执行器和队列管理器连接到工作上下文。

The example calls `recall_storage.search("six flags")` and displays matching stored snippets. Reads and writes are function calls the agent issues itself.

示例调用 `recall_storage.search("six flags")` 并显示匹配的已存片段。读取和写入是智能体自己发起的函数调用。

Source on slide: Figures 3 and 2 from MemGPT · Packer et al., 2023.

课件所列来源：MemGPT，Packer 等，2023 年，图 3 和图 2。图中的微小示例文字以原图为准。

本页总结：外部记忆通过函数调用读写，使有限上下文窗口能够访问窗口外的存储。

### Handling memory conflicts｜处理记忆冲突

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-18.jpg]]

**Figure flow:** Messages → Extraction Phase (summary and recent messages) → new extracted memories → Update Phase (fetch similar memories) → new memories → database; the update tool chooses ADD, UPDATE, DELETE, or NOOP.

**图示流程：**消息 → 提取阶段（摘要与最近消息）→ 新提取的记忆 → 更新阶段（取回相似记忆）→ 新记忆 → 数据库；更新工具从新增、更新、删除、不操作四种动作中选择。

**ADD:** nothing similar is stored yet. **UPDATE:** messages change an existing memory.

**新增：**尚未存储相似内容。**更新：**新消息改变了现有记忆。

**DELETE:** messages negate an existing memory. **NOOP:** messages are already stored in memory, or irrelevant.

**删除：**新消息否定了现有记忆。**不操作：**消息已被记住，或与记忆无关。

Source on slide: Mem0 · Chhikara et al., 2025.

课件所列来源：Mem0，Chhikara 等，2025 年。

本页总结：写入记忆前需要与已有记忆比较，再决定新增、更新、删除或忽略。

### Remembering feedback on trajectories｜记住对行动轨迹的反馈

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-19.jpg]]

attempt → evaluator: predict reward → reflection: generate feedback → retry the same task.

尝试 → 评估器预测奖励 → 反思生成反馈 → 重试同一任务。

**Attempt 1:** “What was a series of battles … fought on October 28, 1776 near White Plains, New York?” `Finish[Battle of White Plains]` — incorrect.

**第一次尝试：**“1776 年 10 月 28 日在纽约州怀特普莱恩斯附近进行的一系列战役是什么？”回答 `Battle of White Plains`（怀特普莱恩斯战役）——错误。

**Generated feedback:** “… the question asked for a series of battles, but I only provided the name of one battle … I will make sure to provide more context, such as the name of the campaign …”

**生成的反馈：**“……问题问的是一系列战役，但我只给出了一场战役的名称……我会补充更多背景，例如战役行动的名称……”

**Attempt 2:** `Finish[The New York and New Jersey campaign]` — correct.

**第二次尝试：**回答 `The New York and New Jersey campaign`（纽约及新泽西战役行动）——正确。

Source on slide: Reflexion · Shinn et al., NeurIPS 2023.

课件所列来源：Reflexion，Shinn 等，NeurIPS 2023。

本页总结：反馈指出第一次答案过窄，促使第二次尝试给出更符合问题范围的答案。

### Similar-trajectory conditioning｜以相似轨迹作为条件

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-20.jpg]]

**What is stored:** whole trajectories, both successes and failures, sometimes rewritten and annotated before storage.

**存储什么：**完整轨迹，包括成功与失败经历；存储前有时会重写并添加标注。

**Where the pool comes from:** collected offline in a training phase, grown while the agent works, and/or hand-written in advance.

**轨迹池从何而来：**可以在训练阶段离线收集、在智能体工作过程中积累，或预先由人编写。

**How it is used:** retrieve the runs most similar to the new task using text embeddings, and include them as few-shot examples.

**如何使用：**利用文本嵌入检索与新任务最相似的运行轨迹，再作为少样本示例放入上下文。

**Figure labels:** Training phase: experience gathering and experience pool. Evaluation phase: experience recall and insight guidance; insight extraction connects the pool to the guidance.

**图示标签：**训练阶段积累经历并形成经历池；评估阶段召回经历并提供经验指导；经验提取连接经历池与指导信息。

Sources on slide: ExpeL · Zhao et al., AAAI 2024; Agent S · Agashe et al., ICLR 2025; Synapse · Zheng et al., ICLR 2024; ICAL · Sarch et al., NeurIPS 2024.

课件所列来源：ExpeL、Agent S、Synapse 与 ICAL，具体作者和会议见英文原文；图来自 ExpeL。图中的小字以原图为准。

本页总结：这类方法保存整条成功或失败轨迹，并在新任务中检索相似轨迹作为示例。

## Inducing skills｜归纳技能
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-21.jpg]]

Inducing skills.

归纳技能。

本页总结：本节开始讨论如何从已有经历中生成可复用技能。

### Skills as reusable chunks of a task｜技能作为任务的可复用片段

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-22.jpg]]

**Search for a product:** “Show me results for {query}.” “To find {query}, I will type it into the store’s search box and submit.” The actions are `fill('element145', {query})` and `click('element147')`.

**搜索商品：**“展示 {query} 的结果。”“为了找到 {query}，我会把它输入商店搜索框并提交。”对应动作是填写搜索框并点击搜索。

**Report a price range:** “What is the price range for {query}?” Reuse the search steps, then add: “The results list a price on each card. I will read the lowest and the highest.” The final action is `send_msg_to_user("{low} to {high}")`.

**报告价格范围：**“{query} 的价格范围是多少？”复用搜索步骤，再添加：“结果列表中每张卡片都有价格，我会读取最低价和最高价。”最后向用户发送“{low} 到 {high}”。

How should a skill be represented? We’ll compare text vs code.

技能应如何表示？接下来比较文本与代码。

本页总结：价格范围任务可以复用商品搜索片段，并在其后添加读取与汇报步骤。

### Skills / program induction in past work｜以往工作中的技能与程序归纳

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-23.jpg]]

**Voyager:** induce functions for increasingly complex action sequences in Minecraft, each calling earlier ones.

**Voyager：**在 Minecraft 中为越来越复杂的动作序列归纳函数，后续函数可以调用先前函数。

**DreamCoder:** induce functions that compress a corpus of solved programs; later search reuses them.

**DreamCoder：**归纳能压缩已解决程序集合的函数，之后在搜索中复用。

**Stitch:** fast symbolic compression; find functions that capture the most shared structure in a corpus.

**Stitch：**进行快速符号压缩，从程序集合中找出覆盖最多共享结构的函数。

**LAPS:** natural-language task descriptions guide which functions are induced and how programs are searched for.

**LAPS：**用自然语言任务描述指导函数归纳和程序搜索。

**LILO:** an LLM writes programs; Stitch compresses them into functions; the LLM names and documents each.

**LILO：**由大语言模型编写程序，Stitch 将它们压缩成函数，再由大语言模型命名并撰写文档。

**Figure labels:** Voyager’s automatic curriculum, iterative prompting mechanism, and skill library are shown over a Minecraft environment; smaller in-figure code is retained in the original slide image.

**图示标签：**Voyager 图示包含自动课程、迭代式提示机制和技能库，运行于 Minecraft 环境；图中的细小代码以原图为准。

Sources on slide: Voyager · Wang et al., 2023; DreamCoder · Ellis et al., 2021; Stitch · Bowers et al., 2023; LAPS · Wong et al., 2021; LILO · Grand et al., 2024.

课件所列来源：Voyager、DreamCoder、Stitch、LAPS 和 LILO，作者及年份见英文原文。

本页总结：相关工作通过函数归纳、程序压缩和自然语言引导，把共享行为转化为可复用程序片段。

### Inducing skills online｜在线归纳技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-24.jpg]]

**Evaluation setting:** a successful evaluation task updates memory before the next task arrives. Evaluate cumulative success rate over all tasks seen so far.

**评估设置：**一个评估任务成功后，会在下一个任务到来前更新记忆；对截至当时所有已见任务计算累计成功率。

**Skill memory:** “search for a product”; “add a product to the wish list”; “report a price range.” It grows across the evaluation stream.

**技能记忆：**“搜索商品”“将商品加入愿望清单”“报告价格范围”；它会随着评估任务序列增长。

**Sequential tasks:** 1. add Sony Bluetooth headphones to my wish list; 2. find gaming accessories added in the last month; 3. what is the price range for wireless keyboards? First induce after success; later apply the stored skill.

**依次到来的任务：**1. 将索尼蓝牙耳机加入愿望清单；2. 查找上个月新增的游戏配件；3. 无线键盘的价格范围是多少？先在成功后归纳，再在后续任务中应用保存的技能。

本页总结：在线设置允许成功任务及时更新技能记忆，并在后续任务中检验复用效果。

### The lifecycle of an induced skill｜归纳技能的生命周期

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-25.jpg]]

**Learn:** episode → judge → induce → admit → memory.

**学习：**经历 → 判断 → 归纳 → 准入 → 记忆。

**Use:** memory → select/retrieve → act → outcomes.

**使用：**记忆 → 选择／检索 → 行动 → 结果。

**Maintain:** outcomes → add → repair → retire → memory.

**维护：**结果 → 新增 → 修复 → 淘汰 → 记忆。

本页总结：归纳技能要经过学习、使用和维护三个阶段，结果反馈会继续改变记忆库。

### Inducing textual representations of skills｜归纳文本形式的技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-26.jpg]]

**Learn: judge → induce → admit.** Natural-language query: “Tell me the number of reviews that our store received so far that mention the term ‘satisfied’.” The episode includes `click("Marketing")`, `click("All Reviews")`, `fill(757, "satisfied")`, `click("Search")`, and `send_msg_to_user("2")`.

**学习：判断 → 归纳 → 准入。**自然语言任务是：“告诉我本店截至目前有多少条评论提到 ‘satisfied’。”经历中包含进入 Marketing、进入 All Reviews、填入 `satisfied`、点击 Search、向用户回复“2”。

**Judge:** “Final state predicted to be correct?” YES proceeds; NO passes. The example uses few-shot prompting with an LM to induce a generalized memory.

**判断器：**“最终状态是否被预测为正确？”是则继续，否则跳过。示例用少样本提示引导语言模型归纳出泛化后的记忆。

**Induced memory:** “Task: Search for reviews matching ‘{term}’.” Actions: “To find reviews for {term}, I will search for ‘{term}’ in the reviews page”; `click("All reviews")`; `fill(757, "{term}")`; `click("Search")`.

**归纳出的记忆：**“任务：搜索匹配 ‘{term}’ 的评论。”动作是进入评论页，点击“All reviews”，把变量 `{term}` 填入搜索框，然后点击“Search”。

Source on slide: Agent Workflow Memory · Wang et al., ICLR 2025. Zora Wang is credited on the slide.

课件所列来源：Agent Workflow Memory，Wang 等，ICLR 2025；页面标注 Zora Wang。

本页总结：示例从一次具体评论搜索中抽取变量化的文本工作流，并经结果判断决定是否入库。

### An induction prompt｜归纳提示词

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-27.jpg]]

**Induction prompt from Agent Workflow Memory:** “Given a list of web navigation tasks, your task is to extract the common workflows.”

**Agent Workflow Memory 的归纳提示词：**“给定一组网页导航任务，你的任务是抽取共同的工作流。”

“Each given task contains a natural language instruction, and a series of actions to solve the task. You need to find the repetitive subset of actions across multiple tasks, and extract each of them out as a workflow.”

“每个任务包含一条自然语言指令和一系列完成任务的动作。你需要找出跨多个任务重复出现的动作子集，并将每个子集提取为一个工作流。”

“Each workflow should be a commonly reused sub-routine of the tasks. Do not generate similar or overlapping workflows. Each workflow should have at least two steps. Represent the non-fixed elements (input text, button strings) with descriptive variable names as shown in the example.”

“每个工作流应是任务中经常复用的子程序。不要生成相似或重叠的工作流。每个工作流至少包含两个步骤。对于输入文本、按钮文字等非固定元素，要像示例那样使用有描述性的变量名。”

Source on slide: AWM · Wang et al., ICLR 2025, Appendix A.1.

课件所列来源：AWM，Wang 等，ICLR 2025，附录 A.1。

本页总结：提示词要求从多个任务中找出不重叠、至少两步、且可用变量表示的常见工作流。

### Cross-task memory compounding｜跨任务记忆的累积效应

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-28.jpg]]

**Chart:** Accumulative success rate (%) versus Number of examples. AWM is compared with a baseline; the labeled gap widens to 22.5 after 40 examples.

**图表：**横轴为示例数量，纵轴为累计成功率（%）；比较 AWM 与基线。图中标注：40 个示例后差距扩大到 22.5。

**Example task labels:** “Find a place by its name”; “Find cafe near a place”; “Get the coordinates of a place”; “Display the route from place A to B”; “Get driving time from A to B”; “Get the zip code of a place”; “Decide if can drive from A to B in a given time”; “Find a Hilton hotel near this location, then show me the shortest walking path to a nearby supermarket …”.

**示例任务标签：**“按名称查找地点”“查找某地附近的咖啡馆”“获取地点坐标”“显示 A 到 B 的路线”“获取 A 到 B 的驾车时间”“获取某地邮编”“判断能否在规定时间内从 A 驾车到 B”“查找该位置附近的希尔顿酒店，然后显示到附近超市的最短步行路线……”

Source on slide: figure from AWM · Wang et al., ICLR 2025.

课件所列来源：AWM，Wang 等，ICLR 2025 的图。末项任务在图中以省略号截断，不能据此还原完整原句。

本页总结：图中展示了随着任务示例增加，AWM 的累计成功率相对基线拉开差距。

### Skills as text vs skills as code｜文本技能与代码技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-29.jpg]]

**Text + examples:** “Task: Search for gaming accessories within a date range.” Its action trajectory navigates to Video Games, fills search terms including product name and year, and executes the search. **Flexible:** the agent interprets and adapts the hint to the current page. **Manual:** it still copies, modifies, and issues every low-level action.

**文本加示例：**任务是“搜索指定日期范围内的游戏配件”。动作轨迹进入 Video Games 类别，填写包含商品名称和年份的搜索词，再执行搜索。**灵活：**智能体会依据当前页面解释和调整提示。**手动：**仍需自行复制、修改并发出每个底层动作。

**Code:** `search_product(search_box_id: str, query: str)` clicks the search box, fills it with the query, and presses Enter. An example call is `search_product('595', 'Macbook')`. **Testable:** run before storing. **Hierarchical:** skills call skills. **Efficient:** one call replaces many model steps. **Rigid:** it performs exactly its programmed actions even when a page changes.

**代码：**`search_product(search_box_id: str, query: str)` 点击搜索框，填入查询词并按回车。示例调用为 `search_product('595', 'Macbook')`。**可测试：**存储前可以运行。**分层：**技能可以调用技能。**高效：**一次调用代替多个模型步骤。**僵硬：**即便页面变化，也会照预设动作执行。

下面的代码按课件原样转录；中文作用说明在上一段，不向原代码添加注释。

```python
def search_product(search_box_id: str, query: str):
    """Search for a product using the search box.
    Args:
        search_box_id: ID of the search input field
        query: Search query string to enter
    Returns:
        None
    Examples:
        search_product('595', 'sony bluetooth headphones')
    """
    click(search_box_id)
    fill(search_box_id, query)
    keyboard_press('Enter')

search_product('595', 'Macbook')
```

Sources on slide: Workflows · AWM, Wang et al., ICLR 2025; Skill · ASI, Wang et al., COLM 2025.

课件所列来源：AWM（工作流）与 ASI（技能），作者及会议见英文原文。

本页总结：文本技能更容易适应页面，代码技能便于测试、组合和压缩步骤，但对页面变化更敏感。

### Inducing code skills｜归纳代码技能

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-30.jpg]]

**Learn: judge → induce → admit.** The query asks for the number of reviews mentioning “satisfied”. The episode visits Marketing → All Reviews, fills “satisfied”, clicks Search, and sends “2”. Few-shot prompting and an LM induce code skills.

**学习：判断 → 归纳 → 准入。**任务要求统计提到 “satisfied” 的评论数量。经历进入 Marketing → All Reviews，填写 “satisfied”，点击 Search，并回复“2”。系统用少样本提示和语言模型归纳代码技能。

**Induced skills:** `search_reviews(search_box_id, search_button_id, search_term)` fills the search field and clicks the search button; `open_marketing_reviews()` navigates through Marketing to All Reviews. The example then calls both functions for `"satisfied"`.

**归纳出的技能：**`search_reviews(...)` 填写搜索框并点击搜索按钮；`open_marketing_reviews()` 从 Marketing 导航到 All Reviews。示例随后调用这两个函数搜索 `"satisfied"`。

下面保留课件中可辨认的代码片段；参数解释在上一段，图中以省略号表示的参数文档仍保留省略号。

```python
def search_reviews(search_box_id, search_button_id, search_term):
    """Search for reviews with a specific term.
    Args: search_box_id: … …
    Examples: search_reviews('757', '704', 'great')"""
    fill(search_box_id, search_term)
    click(search_button_id)

def open_marketing_reviews():
    """Navigate to All Reviews under Marketing.
    Examples: open_marketing_reviews()"""
    click("Marketing")
    click("All Reviews")

open_marketing_reviews()
search_reviews('757', '704', "satisfied")
```

**Judge:** “Final state predicted to be correct? Skills used?” YES proceeds; NO passes. The final `send_msg_to_user("2")` in the screenshot is struck through, indicating it is outside the extracted skill sequence.

**判断器：**“最终状态是否被预测为正确？是否使用了技能？”是则继续，否则跳过。截图中最后的 `send_msg_to_user("2")` 被划去，表示它不属于抽取出的技能序列。

课件图中另有被划去的 `send_msg_to_user("2")`，未写入上述复用函数；中文只解释其功能，不改写代码。

Sources on slide: after ASI · Wang et al., COLM 2025; Voyager is cited as an earlier lineage of code-skill memory in Minecraft. Zora Wang is credited on the slide.

课件所列来源：ASI，Wang 等，COLM 2025；课件还把 Voyager 标为 Minecraft 代码技能记忆的先例，并标注 Zora Wang。

本页总结：代码技能从成功轨迹中抽取可调用函数，并通过判断结果和技能使用情况决定是否保存。

### Code skills allow testing｜代码技能可以接受测试

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-31.jpg]]

**Learn: judge → induce → admit. Code skill admission:** propose a skill for a task; practice the candidate on the task; if a reward model accepts the resulting actions and screenshots, add the candidate to memory; otherwise revise it.

**学习：判断 → 归纳 → 准入。代码技能准入：**针对任务提出候选技能，让候选技能在任务中试运行；如果奖励模型认可动作、截图与任务结果，就将候选技能加入记忆，否则修订它。

以下是课件的准入伪代码；中文流程解释在上一段，代码保持原样。

```python
candidates = propose_skill(task)
episode = practice(candidates, task)

if reward_model(episode.actions, episode.screenshots, task):
    memory.add(candidate)
else:
    candidate = revise(candidate, task)
```

**Example of linting and testing a code skill:** `identify_pill(page, imprint="M366", color="White")` triggers the warning “parameter ‘color’ is defined but never used in the function body.” The proposed patch adds a `color` check and selects the matching “Color (optional)” option.

**代码技能的 lint 与测试示例：**`identify_pill(page, imprint="M366", color="White")` 触发警告：“参数 `color` 已定义，但在函数体中从未使用。”建议的补丁增加对 `color` 的判断，并选择对应的“Color (optional)”选项。

课件中的伪代码和补丁代码保留在原图中；中文说明位于代码外，没有改动原代码。

Source on slide: after SkillWeaver · Zheng et al., 2025, Figure 1.

课件所列来源：SkillWeaver，Zheng 等，2025 年，图 1。

本页总结：可执行技能可在入库前通过试运行、结果判定和代码检查发现问题。

### Task compression with code skills｜代码技能压缩任务步骤

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-32.jpg]]

**Task:** “I recently moved. Can you change my billing address to ‘231 Willow Way, Suite 100, Chicago, IL, 60601’? Then, update my shipping address to: 987 Sycamore Circle, Philadelphia, PA, 19102.”

**任务：**“我最近搬家了。能把账单地址改成 ‘231 Willow Way, Suite 100, Chicago, IL, 60601’ 吗？然后把收货地址更新为 987 Sycamore Circle, Philadelphia, PA, 19102。”

**No memory:** 50 steps, cap. The screenshot shows repeated navigation and per-field address edits before reaching the step limit. **Code skills:** 4 steps. The lower path uses one navigation skill and address-update skills for the two addresses.

**无记忆：**达到 50 步上限。上方截图显示重复导航和逐字段修改地址，在完成前触及步数限制。**使用代码技能：**4 步；下方路径用一次导航技能，以及分别更新两个地址的技能。

**Figure labels:** “redundant steps”, “terminate max steps”, “Reach in one step”, and “Update address in one step”. Screenshot interface text is small; exact per-field operations are retained in the original image.

**图示标签：**“冗余步骤”“达到最大步数而终止”“一步到达”“一步更新地址”。截图中的界面细节较小，逐字段操作以原图为准。

Source on slide: ASI · Wang et al., COLM 2025, Figure 5, shopping site.

课件所列来源：ASI，Wang 等，COLM 2025，图 5，购物网站。

本页总结：这个地址修改案例中，代码技能把重复的浏览器操作封装成更少的调用步骤。

### Code skills raise success and cut steps｜代码技能提高成功率并减少步骤

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-33.jpg]]

**Checkpoints reached ↑:** no memory 41.3%, text skills 59.5%, code skills 80.2%.

**到达检查点的比例 ↑：**无记忆 41.3%，文本技能 59.5%，代码技能 80.2%。

**Steps per task ↓:** no memory 24.5, text skills 20.6, code skills 15.0.

**每个任务的步骤数 ↓：**无记忆 24.5，文本技能 20.6，代码技能 15.0。

Comparison between text and code skills on web tasks with repeated structure. Code skills generally improve success over text skills, and they use fewer steps by the agent.

这是在具有重复结构的网页任务上比较文本和代码技能；课件称代码技能总体上比文本技能更能提高成功率，并减少智能体步骤数。

Source on slide: ASI · Wang et al., COLM 2025, Table 2, averaged over five WebArena sites.

课件所列来源：ASI，Wang 等，COLM 2025，表 2；数值为五个 WebArena 网站的平均结果。

本页总结：在该实验设置下，代码技能达到更多检查点，同时使用更少步骤。

### How general are skills?｜技能能泛化到什么程度？

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-34.jpg]]

Induce skills on tasks on one website; evaluate on another. The screenshot task says, “Show me the least expensive shoe storage.”

在一个网站的任务上归纳技能，再到另一个网站评估。截图中的任务是：“展示最便宜的鞋柜。”

`sort_listings` clicks a dropdown; Target’s sort opens a sidebar. The figure notes that the search skill is correctly reused, but the sort skill expects a dropdown and the Target page instead opens a new sort panel.

`sort_listings` 会点击下拉框，但 Target 的排序功能打开侧边栏。图中标注搜索技能被正确复用，而排序技能只适用于下拉菜单；在 Target 页面上点击“Sort”会打开新的排序面板。

**Figure labels:** “correctly reuse the learned skill”; “only applies to dropdown menu”; “opens a new page instead”.

**图示标签：**“正确复用学到的技能”“仅适用于下拉菜单”“实际打开一个新页面”。

Source on slide: ASI · Wang et al., COLM 2025, Figure 4, WebArena skills on target.com.

课件所列来源：ASI，Wang 等，COLM 2025，图 4，WebArena 技能在 target.com 上的使用。

本页总结：跨网站迁移时，搜索步骤可以复用，但依赖具体页面控件的排序技能可能失效。

### PolySkill: one interface, many implementations｜PolySkill：一个接口，多种实现

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-35.jpg]]

**Maintain: repair → retire.** The table contrasts “PolySkill Abstract Class” with “PolySkill Implementation” for Amazon and Target.

**维护：修复 → 淘汰。**表格对比“PolySkill 抽象类”与 Amazon、Target 上各自的“PolySkill 实现”。

**Abstract methods:** `search_product`, `add_to_cart`, and `checkout`. **Compositional skills:** `find_and_add_to_cart` calls search and add-to-cart; `purchase_item` calls the composite skill and then checkout.

**抽象方法：**`search_product`、`add_to_cart`、`checkout`。**组合技能：**`find_and_add_to_cart` 调用搜索与加入购物车；`purchase_item` 再调用该组合技能和结账。

**Site implementations:** Amazon and Target supply their own primitive browser actions for the same abstract methods.

**网站实现：**Amazon 和 Target 分别为相同抽象方法提供自己的底层浏览器操作。

Compositions are written once against the abstract methods; each website implements only the primitive browser actions.

组合逻辑只需基于抽象方法编写一次；每个网站只实现原始浏览器动作。

课件中的完整代码表格已保留在原图中；中文说明只概括可确认的方法和调用关系，不改写代码。

Source on slide: PolySkill · Yu et al., ICLR 2026, Table 1.

课件所列来源：PolySkill，Yu 等，ICLR 2026，表 1。

本页总结：PolySkill 用抽象接口复用组合流程，同时允许不同网站提供各自的底层实现。

### Consequences of skill representation｜技能表示方式的影响

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-36.jpg]]

**Retrieved episode:** preserves concrete behavior; long and hard to transfer.

**检索出的完整经历：**保留具体行为；但内容长，难以迁移。

**Text skill:** provides flexible guidance; does not improve efficiency.

**文本技能：**提供灵活指导；课件认为它不改善执行效率。

**Code skill:** executable, composable, efficient; can be brittle.

**代码技能：**可执行、可组合、效率高；但可能脆弱。

How much of the behavior is left to the model, and how much is fixed in the artifact?

有多少行为留给模型临场决定，又有多少被固定在产物中？

本页总结：三种表示方式在具体性、灵活性、效率与可迁移性之间有所权衡。

## The skill lifecycle｜技能的生命周期
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-37.jpg]]

The skill lifecycle.

技能的生命周期。

本页总结：本节转向技能的学习、使用、维护与淘汰。

### Learning from failures｜从失败中学习

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-38.jpg]]

**Episode:** “Provide me with the complete names of Bluetooth headphones from Sony, and also share the price range for the available models.” The agent searches “Bluetooth headphones Sony” → 5,578 results across store departments, 12 per page → repeated next-page actions → step limit; nothing sent to the user. Failure.

**经历：**“请列出索尼蓝牙耳机的完整名称，并告知现有型号的价格范围。”智能体搜索“Bluetooth headphones Sony”→ 返回跨商店部门的 5,578 条结果，每页 12 条 → 不断翻页 → 达到步数上限，未向用户发送结果。任务失败。

**Induced strategy — “Search query optimization”:** a vague query buried the answer under thousands of loose matches; tighten the query before browsing.

**归纳策略——“优化搜索词”：**模糊查询使答案淹没在数千条宽泛匹配中；浏览前应缩小查询范围。

**“Adjust number of items displayed per page”:** twelve per page makes every “next” cost a step for little coverage.

**“调整每页显示的条目数”：**每页只有 12 条，使每次点击“下一页”都耗费一步，却只覆盖少量结果。

**“Use filters available”:** sidebar category filters can shrink the list without paging.

**“使用可用筛选器”：**侧边栏类别筛选可以不用翻页就缩小结果集合。

Source on slide: ReasoningBank · Ouyang et al., ICLR 2026, appendix case study.

课件所列来源：ReasoningBank，Ouyang 等，ICLR 2026，附录案例。

本页总结：失败轨迹可用于归纳搜索词、每页条数和筛选器的改进策略。

### Failures help some memory types and hurt others｜失败对不同记忆类型的作用不同

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-39.jpg]]

**Chart:** success-only versus with-failure memory. Synapse: 40.6 versus 41.7; AWM: 44.4 versus 42.2; ReasoningBank: 46.5 versus 49.7. The no-memory baseline is 39.0.

**图表：**比较仅保存成功经历与加入失败经历。Synapse：40.6 对 41.7；AWM：44.4 对 42.2；ReasoningBank：46.5 对 49.7。无记忆基线为 39.0。

Failures help substantially when inducing strategies (ReasoningBank). Failures are less helpful with trajectories (Synapse) or workflows (AWM): demonstrations of what not to do?

归纳策略时，失败经历带来明显帮助（ReasoningBank）。对于轨迹（Synapse）或工作流（AWM），失败经历的帮助较弱；课件提出疑问：它们是否更像“不要这么做”的示例？

Source on slide: ReasoningBank · Ouyang et al., ICLR 2026, WebArena shopping, Gemini-2.5-flash.

课件所列来源：ReasoningBank，Ouyang 等，ICLR 2026；实验环境为 WebArena shopping、Gemini-2.5-flash。

本页总结：失败经历是否有用取决于记忆表示；图中对策略归纳有利，对工作流示例则可能不利。

### How much does judge accuracy matter?｜判断器准确率有多重要？

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-40.jpg]]

**Setup:** the real judge is imperfect. To measure its impact, replace it with simulated judges: flip the true label with a fixed probability, ranging from oracle to coin flip.

**设置：**真实判断器并不完美。为衡量影响，实验改用模拟判断器：以固定概率翻转真实标签，使准确率从“神谕”逐步降到抛硬币水平。

**Chart:** simulated judge accuracy 100%, 90%, 80%, 70%, 60%, 50%; corresponding success rates 52.4, 49.7, 48.7, 49.7, 47.6, 47.6.

**图表：**模拟判断器准确率分别为 100%、90%、80%、70%、60%、50%；对应成功率为 52.4、49.7、48.7、49.7、47.6、47.6。

**Result:** performance depends on judge accuracy, but improves across a wide range of judge qualities.

**结果：**表现受判断器准确率影响，但在较宽的判断质量范围内仍有改善。

Source on slide: ReasoningBank · Ouyang et al., ICLR 2026, judge calibration analysis.

课件所列来源：ReasoningBank，Ouyang 等，ICLR 2026，判断器校准分析。

本页总结：更准确的判断器总体上更有利，但该实验中并非只有完美判断器才有收益。

### The cost of over-retrieval｜过量检索的代价

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-41.jpg]]

**Use: retrieve → act. Chart:** number of retrieved experiences 0, 1, 2, 3, 4; success rates 39.0, 49.7, 46.0, 45.5, 44.4.

**使用：检索 → 行动。图表：**检索经历数量为 0、1、2、3、4 时，成功率分别为 39.0、49.7、46.0、45.5、44.4。

Retrieving additional experiences can cause performance to degrade. This example comes from ReasoningBank; SkillsBench found a similar result for human-curated skills.

多检索经历可能让表现下降。图示来自 ReasoningBank；课件称 SkillsBench 对人工筛选技能也观察到类似现象。

Some experiences may be irrelevant: limitations of the memory. The agent may be limited in what it can condition on.

一些经历可能无关，反映记忆内容本身的局限；智能体能有效利用的条件信息也可能有限。

Source on slide: ReasoningBank · Ouyang et al., ICLR 2026, WebArena shopping.

课件所列来源：ReasoningBank，Ouyang 等，ICLR 2026，WebArena shopping。

本页总结：示例中检索一条经历时最好，继续增加检索量反而降低成功率。

### Memory consolidation｜记忆整合

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-42.jpg]]

**Maintain: repair → retire.** TroVE drops any function used fewer than ½·log₁₀(n) times, where n is the number of examples seen so far.

**维护：修复 → 淘汰。**TroVE 删除使用次数少于 ½·log₁₀(n) 的函数，其中 n 是截至当前见过的示例数量。

**Charts:** function-library size versus number of examples, with and without forgetting, on MATH Algebra, HiTab, and GQA. The plots label library-size reductions of 74%, 83%, and 90%, respectively.

**图表：**在 MATH Algebra、HiTab 和 GQA 三个任务集上，对比有无遗忘机制时函数库大小随示例数量的变化。图中分别标注函数库规模缩减 74%、83% 和 90%。

Sources on slide: TroVE · Wang et al., ICML 2024; also “Not All Skills Help” — a skill helping one task type can hurt another.

课件所列来源：TroVE，Wang 等，ICML 2024；另引“Not All Skills Help”，指出有助于一类任务的技能可能伤害另一类任务。

本页总结：遗忘低频函数可以缩小技能库；课件同时提醒技能的价值可能因任务类型而异。

### Training the skill inducer｜训练技能归纳器

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-43.jpg]]

**Task 1:** add Sony headphones to my wish list; write and run a `search(query)` skill; task succeeds. **Shared memory:** save `search(query)`, whose value is unknown until reuse. **Task 2:** find the wireless-keyboard price range; retrieve and call `search(query)`; task succeeds.

**任务 1：**将索尼耳机加入愿望清单；编写并运行 `search(query)` 技能；任务成功。**共享记忆：**保存 `search(query)`，其价值只有复用后才能知道。**任务 2：**查找无线键盘的价格范围；检索并调用 `search(query)`；任务成功。

Task 1’s reward says whether Task 1 succeeded, not whether saving part of its solution was worthwhile. Only a later task can reveal that. Put the later task inside the training example: two related tasks in one rollout [SAGE], or one long trajectory [AgeMem].

任务 1 的奖励只能说明该任务是否成功，不能说明保存其中一部分解法是否值得；只有后续任务能验证复用价值。因此把后续任务纳入训练样本：可以在一次运行中放两个相关任务 [SAGE]，或使用一条较长轨迹 [AgeMem]。

**Task 1 reward:** `r₁ + 1[both succeed] · 1[task 2 reused its skill]`. **Scenario completion, AppWorld test-normal:** outcome only 55.4; both tasks succeed 56.6; successful skill reuse 60.7.

**任务 1 奖励：**原奖励 `r₁` 加上“两个任务均成功”与“任务 2 复用了任务 1 技能”两个指示函数的乘积。**AppWorld test-normal 场景完成分数：**仅用结果奖励为 55.4；奖励两任务成功为 56.6；奖励成功复用技能为 60.7。

Sources on slide: SAGE · Wang et al., ACL 2026, AppWorld, Qwen2.5-32B; AgeMem · Yu et al., ACL 2026.

课件所列来源：SAGE，Wang 等，ACL 2026，AppWorld 与 Qwen2.5-32B；AgeMem，Yu 等，ACL 2026。

本页总结：技能保存是否值得，要看后续任务能否成功复用；训练目标可直接奖励这种跨任务复用。

### Discussion: what should persist?｜讨论：什么应该持久保存？

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-44.jpg]]

exact episode ↔ general skill; flexible guidance ↔ committed execution; reuse what exists ↔ explore and replace; grow the memory ↔ update, merge, delete.

具体经历 ↔ 通用技能；灵活指导 ↔ 固定执行；复用现有内容 ↔ 探索并替换；增长记忆库 ↔ 更新、合并、删除。

1. What would you store as an episode, a fact, a lesson, a text skill, or code — and why?

1. 哪些内容应存为完整经历、事实、经验教训、文本技能或代码？为什么？

2. When should an agent delete a skill? Revise it?

2. 智能体何时应删除一项技能？何时应修订它？

3. What’s the right balance between agent and human effort in creating and using skills?

3. 在创建和使用技能时，智能体与人各应承担多少工作？

本页总结：讨论聚焦记忆粒度、执行灵活度、复用与替换，以及技能库的增长和维护。

### Ownership of memory decisions｜记忆决策的责任归属

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-45.jpg]]

**Author or induce:** human effort is valuable when the skill or policy is already known; agent effort is valuable when it must be discovered through interaction.

**编写或归纳：**技能或政策已知时，人的投入更有价值；需要通过交互才能发现时，智能体的投入更有价值。

**Verify and admit:** human effort is valuable when correctness is normative or high-stakes; agent effort is valuable when outcomes are executable and cheap to test.

**验证和准入：**正确性涉及规范判断或高风险时，人的投入更有价值；结果可执行且测试成本低时，智能体的投入更有价值。

**Select and use:** human effort is valuable when rare exceptions need contextual judgment; agent effort is valuable when routing repeats and produces feedback.

**选择和使用：**罕见例外需要结合情境判断时，人的投入更有价值；路由决策反复出现且有反馈时，智能体的投入更有价值。

**Maintain:** human effort is valuable when accountability requires an owner; agent effort is valuable when drift is visible in outcomes and repairable.

**维护：**责任追踪需要明确负责人时，人的投入更有价值；变化能从结果中观察到且可修复时，智能体的投入更有价值。

本页总结：课程按编写、验证、使用和维护四类决策，区分人和智能体各自更适合承担的工作。

### Questions?｜有问题吗？

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/04 MemoryAndSkills/lecture-04-memory-and-skills-原图/slide-46.jpg]]

Questions? Next Class: Planning.

有问题吗？下节课：规划。

本页总结：本讲结束；下一讲主题为规划。
