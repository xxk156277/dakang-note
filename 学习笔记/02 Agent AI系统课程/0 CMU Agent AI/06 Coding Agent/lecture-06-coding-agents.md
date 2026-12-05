## Agentic coding｜智能体式编码
### From single-step to agentic coding｜从单步编码到智能体式编码
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-32.jpg)
Single-step coding: self-contained prompt → reasoning + code → evaluate the answer. 
Agentic coding: issue + existing files → search → edit → run tests ↺ → patch + evidence.

单步编码：完整独立的提示词 → 推理与代码 → 评估答案。
智能体式编码：议题与现有文件 → 搜索 → 编辑 → 运行测试并循环 → 提交补丁与证据。

**本页小结：**智能体式编码加入对现有仓库的搜索、编辑和验证循环。
### The localize–edit–verify loop｜定位—编辑—验证循环
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-33.jpg)
Repository: `cli.py`, `config.py`, `test_config.py`. Localize: where does zero become the default? Edit: default only when the value is None. Verify: zero + default cases + caller regressions. Failure → revise the hypothesis. Source: SWE-agent interaction-loop concepts; original teaching diagram.

仓库包含 `cli.py`、`config.py` 和 `test_config.py`。
定位：零在哪里变成了默认值？
编辑：仅在值为 `None` 时采用默认值。
验证：检查零值、默认值场景及调用方回归。若失败，则修正假设。
来源：SWE-agent 交互循环概念；

> **本页小结**：定位、编辑和验证形成循环，失败时需要回到假设本身。

### Localize: find the cause｜定位：找出原因
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-34.jpg)
Localize the implementation: `rg 'retries' buggy_config.py` finds `return config.get("retries") or 3`. Zero is falsy: inspect the defaulting rule.

定位实现：在 `buggy_config.py` 中搜索 `retries`，发现 `return config.get("retries") or 3`。零在布尔判断中为假值，因此需要检查取默认值的规则。

Reproduce the behavior: `RETRY_MODULE=buggy_config python3 -m unittest test_config.RetryTests.test_zero` → `AssertionError: 3 != 0`, `FAILED (failures=1)`. Now repair the condition, not the test.

复现行为：运行指定的单元测试，得到 `AssertionError: 3 != 0`，1 个测试失败。接下来应修复条件判断，而不是修改测试。课件中的命令原样保留于上文，未在本机执行。

> **本页小结**：搜索定位到 `or 3`，失败测试确认显式零值被错误替换。

### Edit: change the defaulting rule｜编辑：修改默认值规则
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-35.jpg)
Before: `return config.get("retries") or 3` — all falsy values select the default. After: `value = config.get("retries")`; `return 3 if value is None else value` — an explicit zero now survives.

修改前：使用 `or 3`，所有假值都会选择默认值。修改后：先读取 `value`，仅当它是 `None` 时返回 3；显式设置的零因此得以保留。

> **本页小结**：用是否为 `None` 的明确判断替代宽泛的真假判断。
### Verify: check the fix and regressions｜验证：检查修复与回归
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-36.jpg)

Run the existing tests: `python3 -m unittest -v test_config`. Missing → 3 PASS; None → 3 PASS; zero → 0 PASS; positive → 2 PASS. Ran 4 tests: OK.

运行现有测试：缺失值 → 3，通过；`None` → 3，通过；零 → 0，通过；正值 → 2，通过。共 4 个测试，结果为 OK。这是课件中的示例结果，不是本次实际运行的结果。

Use failures to guide the next step: zero still becomes three? Localize where the value changes. A default case breaks? Edit the rule, then verify again.

利用失败指导下一步：若零仍变成三，则定位值发生变化的位置；若默认值场景失败，则修改规则并重新验证。

> **本页小结：**验证既要覆盖原来的零值缺陷，也要覆盖默认值和其他输入的回归。

### An alternative: a fixed workflow｜另一种方式：固定工作流
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-37.jpg)

Figure stages: Project Codebase + Issue → Repo structure → Localize to Top-N Files → Localize to Classes & Functions → Localize to Edit Locations → Generate Patches → Generate Reprod. Tests → Filter & Rank Patches → Submitted Patch. Source: Xia et al. · Agentless, original overview figure.

图示阶段：项目代码库与议题 → 仓库结构 → 定位前 N 个相关文件 → 定位类与函数 → 定位编辑位置 → 生成补丁 → 生成复现测试 → 过滤并排序补丁 → 提交补丁。

基本废弃，之前比较好是因为LLM的重点做单步验证的训练

> **本页小结：Agentless 图示展示了一条分阶段的固定问题解决工作流。

## Coding toolsets｜编码工具集

### Coding with a shell-only toolset｜仅使用 Shell 工具集编码
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-39.jpg)
Model: choose a command → bash → one shell interface. Read / search: `rg`, `cat`, `find`. Edit files: `sed`, Python, `patch`. Execute checks: `pytest`, build commands. Return: output + exit status + timeout. Source: mini-SWE-agent, shell-only interface and execution model.

模型选择命令 
→ 交给 bash 
→ 使用统一的 Shell 接口。
	读取与搜索可用 `rg`、`cat`、`find`；
	编辑可用 `sed`、Python、`patch`；
	检查可运行 `pytest` 和构建命令。
→ 工具返回输出、退出状态和超时信息。
→ 模型

> **本页小结：一个 Shell 接口可以承载搜索、编辑与验证，并向模型返回执行反馈。

### Editing with shell commands｜使用 Shell 命令编辑
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-40.jpg)

Replace text with `sed`: `sed 's/^RETRIES = 3$/RETRIES = 5/' settings.py > settings.new`; `mv settings.new settings.py`. Match the line, write the result, replace the file.

用 `sed` 替换文本：匹配整行 `RETRIES = 3`，将结果写入新文件，再替换原文件。上述命令来自课件，仅作为原文示例展示。

One shell, many editing methods: `sed` / `awk` for text patterns and line-based changes; Python scripts for computed replacements across files.

一个 Shell 接口可调用多种编辑方式：`sed` / `awk` 适合文本模式与逐行修改；Python 脚本适合跨文件计算和替换。

> **本页小结：Shell 工具集可以组合简单文本替换与脚本化编辑。

### Whole files and text replacements｜整文件与文本替换
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-41.jpg)

Whole file · `settings.py`: `RETRIES = 5`; `TIMEOUT = 30`. Simple to apply; repeats unchanged code. Pi write · OpenCode write · OpenHands create.

整文件方式：写出 `settings.py` 的完整内容，包括 `RETRIES = 5` 和 `TIMEOUT = 30`。应用简单，但会重复未改动的代码。课件列举 Pi write、OpenCode write 和 OpenHands create。

Search / replace: send old and new; `<<<<<<< SEARCH` / `RETRIES = 3` / `=======` / `RETRIES = 5` / `>>>>>>> REPLACE`. Compact; needs an unambiguous match. OpenHands · Pi · OpenCode edit.

搜索与替换方式：发送旧文本和新文本，并用 `SEARCH`、`REPLACE` 分隔。格式紧凑，但要求旧文本能被明确匹配。课件列举 OpenHands、Pi 和 OpenCode edit。

Sources: Aider formats; OpenHands; Pi; OpenCode. 来源：Aider 格式文档，以及 OpenHands、Pi、OpenCode 资料。

> **本页小结：整文件写入较直接，搜索替换较紧凑，但后者依赖无歧义匹配。

### Diffs and patch commands｜差异格式与补丁命令
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-42.jpg)

统一差异格式：记录旧文件和新文件、区块行号、删除行、添加行以及上下文。标准格式使用行号与上下文；课件指出 Aider 可省略区块行号。

文件操作式补丁（Codex 语法）：用补丁起止标记、文件操作标记和上下文表示修改，不需要行数。课件同时列举 Codex，以及依预设而定的 OpenCode / OpenHands。


> **本页小结：不同编辑格式表达相同修改时，对行号、上下文和文件操作的要求不同。

### Diff format can make a big difference｜差异格式可能造成显著差异
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-43.jpg)

Method inside a large class → move to a top-level function → check syntax and code preservation. Aider refactoring benchmark: 89 Python tasks. GPT-4 Turbo (`gpt-4-1106-preview`) benchmark success rate: SEARCH / REPLACE 20%; simplified unified diff 61%. Source: Aider unified-diff experiment and refactoring benchmark.

将大类内部的方法移至顶层函数，并检查语法和原有代码是否保留。Aider 重构基准包含 89 个 Python 任务；课件报告 GPT-4 Turbo（`gpt-4-1106-preview`）在该基准上的成功率：SEARCH / REPLACE 为 20%，简化统一差异为 61%。来源：Aider 的统一差异实验与重构基准。

**本页小结：**在该特定基准和模型上，编辑格式与任务成功率明显相关。

### Finding relevant code｜寻找相关代码
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-44.jpg)

Start with the symptom: `rg 'retries' .`. A flag, a loader, and a retry loop may all match. Follow the value: configuration input — where is zero first read? Defaulting logic — where does zero become three?

从症状开始：搜索 `retries`。标志位、加载器和重试循环都可能匹配。
随后追踪数值：
- 在配置输入处，零最先在哪里被读取？
- 在默认值逻辑处，零在哪里变成了三？

> **本页小结：**关键词搜索是起点，还需要沿数据流追踪错误值的变化位置。

### Navigating code with dependency graphs｜用依赖图导航代码
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-45.jpg)

Issue: zero becomes three. `cli.py` / `configure_client` calls `config.py` / `retry_count(config)`; `client.py` contains the retry loop and uses the result; `test_config.py` tests zero / None / missing. Retrieve the relevant neighborhood, then check it with execution. Source: Chen et al., 2025 · LocAgent.

问题：零变成了三。`cli.py` 的 `configure_client` 调用 `config.py` 的 `retry_count(config)`；`client.py` 中的重试循环使用其结果；`test_config.py` 覆盖零、`None` 和缺失值。先取出相关代码邻域，再通过执行检查。来源：Chen 等，2025 年，LocAgent。

**本页小结：**调用与测试关系有助于缩小定位范围，最终仍需执行验证。

## Coding agent evaluation and training｜编码智能体的评估与训练

### Evaluating issue resolution｜评估议题解决情况
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-47.jpg)
SWE-Bench Task: codebase + problem + tests → language model generates patch → harness applies patch and tests, runs scripts, logs results → results. Fail → pass: requested repair. Pass → pass: preserved behavior. Source: Jimenez et al. · SWE-bench evaluation pipeline, original source figure.

SWE-bench 任务：代码库、问题描述与测试 → 语言模型生成补丁 → 评测装置应用补丁与测试、运行脚本并记录结果 → 得到评测结果。原来失败而修改后通过，表示目标修复；原来通过且修改后仍通过，表示已有行为得以保留。

> **本页小结：议题修复评估同时关注目标失败是否变为通过，以及原有通过项是否保持通过。

### Building runnable training tasks｜构建可运行的训练任务

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-48.jpg)

Runnable task: starting state = files + dependencies + test command; issue = requested behavior + reproduction; checks = bug fails before, repair restores behavior. Validate the environment before collecting training trajectories. Source: SWE-Gym executable training environments.

可运行任务：
初始状态包含文件、依赖和测试命令；
议题描述目标行为与复现方式；
检查要求缺陷在修改前失败、修复后恢复正确行为。

在收集训练轨迹前先验证环境。

**本页小结：**训练任务需要可复现的起点、明确的行为目标与可执行检查。

### RL for multi-step code repairs｜多步骤代码修复的强化学习

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-49.jpg)

Assistant actions: search → edit → test / finish. Example: find `config.py` → preserve zero → check regressions. Feedback: files found = context only; patch applied; test output; terminal reward = repaired or not. A late failure does not identify which earlier decision was wrong.

智能体动作：搜索 → 编辑 → 测试或结束。示例：找到 `config.py` → 保留零值 → 检查回归。反馈包括找到的文件（仅提供上下文）、补丁应用结果、测试输出，以及是否完成修复的最终奖励。较晚出现的失败并不能指出更早的哪个决策出错。

Objective: maxθ Eτ∼πθ [R(τ)]. Source: Jain et al., 2025 · R2E-Gym.

目标公式表示调整策略参数，使轨迹的期望奖励最大化。来源：Jain 等，2025 年，R2E-Gym。

**本页小结：**多步骤修复有终局奖励，但把结果归因到中间动作并不直接。

### Training data and inference compute｜训练数据与推理算力

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-50.jpg)

Training scale: Training Time Scaling. Vertical: SWE-bench Verified Resolved (%). Horizontal: Number of Training Trajectories. Inference scale: learned-verifier selection; Inference Time Scaling. Vertical: SWE-bench Verified Resolved (%). Horizontal: Number of Agent Rollouts. Source: Pan et al., 2024 · SWE-Gym · 32B model.

训练规模：训练时间扩展图，纵轴为 SWE-bench Verified 解决率（%），横轴为训练轨迹数。推理规模：通过学习得到的验证器选择候选；推理时间扩展图，纵轴同为解决率（%），横轴为智能体运行次数。来源：Pan 等，2024 年，SWE-Gym，320 亿参数模型。

**本页小结：**两幅图分别展示增加训练轨迹和增加推理时运行次数与解决率的关系。

### Creating repair tasks by injecting bugs｜通过注入缺陷创建修复任务

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-51.jpg)

Real Repositories: source code + unit tests → Environment Creation: SWE-agent attempts to install the repo and execute tests; developer writes Dockerfile based on SWE-agent work → Task Generation Strategies: procedural modification, LM generated, combine bugs, PR mirroring → New Task Instances: environment image + synthetic tasks with generated issue, bugged patch, verified tests.

真实仓库：源代码与单元测试 → 环境创建：SWE-agent 尝试安装仓库并运行测试，开发者依据执行过程编写 Dockerfile → 任务生成策略：程序化修改、模型生成、组合缺陷、镜像 PR → 新任务实例：环境镜像与包含生成议题、缺陷补丁、已验证测试的合成任务。

Prepare executable baseline. Mutate code, not tests. Keep new test failures. Source: Yang et al., 2025 · SWE-smith, original pipeline figure.

准备可执行的基线；修改代码而不是测试；保留新出现的测试失败。来源：Yang 等，2025 年，SWE-smith 原始流程图。

**本页小结：**可运行基线和新产生的失败测试，是注入缺陷任务成立的关键。

### Injecting and checking a bug｜注入并检查一个缺陷

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-52.jpg)

Working baseline: `value = config.get("retries")`; `return 3 if value is None else value` — all four existing tests pass. Mutate the condition: `return 3 if not value else value` — zero now becomes three; its test fails.

正确基线：先读取 `retries`，仅在值为 `None` 时返回 3；现有 4 个测试都通过。改变条件：使用 `not value`，零因此变成三，对应测试失败。

Before: 4 pass → Mutated: 3 pass · 1 fail → Restored: 4 pass. Source: SWE-smith procedural mutation and execution validation.

修改前：4 个通过 → 注入缺陷后：3 个通过、1 个失败 → 恢复后：4 个通过。来源：SWE-smith 的程序化变异与执行验证。

**本页小结：**通过前后测试结果确认注入的缺陷真实改变了行为且可被恢复。

### Working across programming languages｜跨编程语言工作

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-53.jpg)

Python: `pyproject.toml`, `src/`, `tests/`, `pytest`. TypeScript: `package.json`, `src/`, `tests/`, `npm test`. Rust: `Cargo.toml`, `src/`, `tests/`, `cargo test`. Read the project configuration before choosing build and test commands. Sources: Multi-SWE-bench; SWE-bench Multilingual.

Python 项目示例使用 `pyproject.toml`、`src/`、`tests/` 和 `pytest`；TypeScript 项目示例使用 `package.json`、`src/`、`tests/` 和 `npm test`；Rust 项目示例使用 `Cargo.toml`、`src/`、`tests/` 和 `cargo test`。选择构建与测试命令前应阅读项目配置。来源：Multi-SWE-bench、SWE-bench Multilingual。

**本页小结：**跨语言智能体需要根据项目配置选择相应工具链。

### Multi-harness training｜多执行框架训练
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-54.jpg)

执行框架（harness）由提示词、工具、智能体循环和上下文管理组成。示例包括 OpenHands、OpenCode、Codex。同一权重的共享模型在不同框架中执行任务；补丁接受测试检查并得到奖励；轨迹和奖励用于更新模型。

Nemotron 3 Ultra：每种任务分布使用至少两种执行框架。Polar：原生执行框架调用共享模型 API 代理。来源：Nemotron 3 Super、Nemotron 3 Ultra、Polar 以及执行框架实现资料。

> **本页小结：课件展示多个执行框架共享模型训练轨迹的方式。

## Frontend development｜前端开发

### Agent-powered frontend development｜智能体驱动的前端开发
![原始幻灯片](slide-56.jpg)

Localize: find components and event handlers → Edit: change logic and styles → Verify in the browser: exercise behavior (type → click → check saved state); inspect the rendered page (screenshot → visual understanding). Revise when a check fails. Source: Yang et al., 2024 · SWE-bench Multimodal; browser and screenshot tools for SWE-agent.

定位：找到组件和事件处理器 
→ 编辑：修改逻辑与样式 
→ 在浏览器中验证：输入、点击并检查保存状态；查看渲染后的页面，通过截图理解视觉结果。
→ 检查失败时继续修改 
→ 编辑：修改逻辑与样式 

> **本页小结：前端开发同时需要验证交互行为和渲染外观。

### Browser agents and automation scripts｜浏览器智能体与自动化脚本

![原始幻灯片](slide-57.jpg)

Browser agent: model chooses each next action; observe → choose action → type / click in the browser; adaptive exploration, next class. Playwright script: model writes a repeatable check; fill Name with spaces `fill()` → click Save contact `click()` → assert saved state `expect()` → capture an image `screenshot()`; programmed sequence + assertions.

浏览器智能体(适合自适应探索)：
模型观察当前状态后选择下一步
在浏览器中输入或点击；

Playwright 脚本：模型编写可重复运行的检查；
1. 在 Name 中填入空格
2. 点击 Save contact
3. 断言保存状态
4. 截取图片；
(本质是预设步骤与断言)


> **本页小结：浏览器智能体偏向动态选动作，自动化脚本提供可重复的步骤和断言。

### Verifying a frontend repair｜验证前端修复

![原始幻灯片](slide-58.jpg)

Before: blank record saved. After: blank name rejected. Edit: `value.length` → `value.trim().length`. Behavior: 0 records; valid names still save. Appearance: error visible and readable beside Name. Sources: runnable classroom example; Playwright assertions; visual checks.

修改前：空白名称也能保存记录。修改后：空白名称被拒绝。改动是将 `value.length` 改为 `value.trim().length`。行为检查：没有新记录，合法名称仍可保存。外观检查：错误提示在 Name 字段旁可见且可读。来源：可运行课堂示例、Playwright 断言和视觉检查。

**本页小结：**该前端修复同时检查了拒绝空白输入、保留正常保存和错误提示可见性。

### Evaluating visual issue resolution｜评估视觉问题的解决情况

![原始幻灯片](slide-59.jpg)

Issue + image: observed blank name; expected reject it; starting repository → candidate patch: change validation → execution checks: blank → error, no new record; regression checks: valid name → save, existing tests pass. An image in the issue does not make image similarity the grading rule. Source: SWE-bench Multimodal, issue images and test-based patch evaluation.

议题与图片说明观察到空白名称并要求拒绝保存；给定起始仓库后，候选补丁修改校验逻辑；执行检查要求空白输入出现错误且不新增记录；回归检查要求合法名称仍能保存、已有测试继续通过。议题附带图片，并不意味着评分规则就是图片相似度。来源：SWE-bench Multimodal 的议题图片与基于测试的补丁评估。

**本页小结：**视觉问题仍需要根据要求验证实际行为及回归结果。

## Broader software development｜更广泛的软件开发
![原始幻灯片](slide-60.jpg)

### From requirements to maintenance｜从需求到维护
![原始幻灯片](slide-61.jpg)

Requirements: user needs, compatibility → Implementation loop: edit ↔ test → Review: diff + evidence, release decision → Deploy / monitor: production signals, rollback path → Maintain: new requests, observed failures. A test pass is one step, not the release decision.

需求：
用户需要与兼容性 → 实现循环：
编辑与测试 → 评审：
差异和证据、发布决策 → 部署与监控：
生产信号、回滚路径 → 维护：新需求和观察到的故障。
测试通过只是其中一步，并不等同于发布决策。

**本页小结：**软件开发任务贯穿需求、实现、评审、发布监控和维护。

### Where developers spend their time｜开发者如何分配时间

![原始幻灯片](slide-62.jpg)

Coding: reading / writing code and tests — 15%. Other activities: 85% combined. Meetings + email 25%; debugging / bug fixing 14%; running tests 8%; code review 5%; requirements + documentation 6%; helping + sync-ups + networking 11%; learning + admin + various 8%; breaks 8%. Share of reported workday. Source: Meyer et al., 2019 · Table 2 · 5,928 self-reported Microsoft workdays.

编码，即阅读和编写代码与测试，占 15%；
其他活动合计 85%。
会议与邮件 25%；
调试或修复缺陷 14%；
运行测试 8%；
代码评审 5%；
需求与文档 6%；
帮助同事、同步与建立联系 11%；
学习、行政与其他 8%；
休息 8%。
这些是自报工作日的时间占比。

**本页小结：**该样本中的代码读写只占工作日的一部分，课件据此引入更广泛的开发任务。

### Comparing software development tasks｜比较软件开发任务

![原始幻灯片](slide-63.jpg)

| 任务 | 产物 | 环境与验证方式 | 时间跨度 |
|---|---|---|---|
| 修复 | 补丁 | 仓库与回归测试 | 一个议题 |
| 创建库 | 实现 | 项目骨架与包测试 | 多个函数 |
| 生成测试 | 新测试 | 缺陷版与修复版的区分能力 | 一个行为 |
| 修复 CI | 代码或配置 | 工作流与必需检查 | 一次构建运行 |
| 持续演进 | 累积修改 | 持久化应用、里程碑与回归检查 | 相互依赖的任务 |

**本页小结：**不同软件开发任务的产物、验证环境和时间跨度各不相同。

### Task: localization｜任务：定位

![原始幻灯片](slide-64.jpg)

Search policy: issue + repository; inspect / search → predicted file `django/…/datetime.py`, module `TruncDate`, function `as_sql` → reward: F1 at each of 3 levels. Compare with locations in the gold patch; the patch is not policy input. Source: CodeScout, 2026.

搜索策略接收议题与仓库，执行检查和搜索，预测文件 `django/…/datetime.py`、模块 `TruncDate` 与函数 `as_sql`。奖励按三个层级分别计算 F1。预测位置与标准补丁中的位置比较，但标准补丁不是策略输入。来源：CodeScout，2026 年。

**本页小结：**定位任务评估能否在不知道标准补丁内容的情况下找到相关代码位置。

### Task: app creation and modification｜任务：创建与修改应用

![原始幻灯片](slide-65.jpg)

Requirements: product / feature description. Zero-to-One: build a new application, 15 apps. Vibe-on-Ref: extend a reference MVP, 45 apps. Vibe-on-Vibe: extend the agent’s earlier MVP, 45 apps. Each result is checked using human-authored browser test plans. Source: ViBench; collection and evaluator definitions checked 2026-09-07.

输入是产品或功能需求描述。
Zero-to-One：创建新应用，15 个应用。
Vibe-on-Ref：扩展参考 MVP，45 个应用。
Vibe-on-Vibe：扩展智能体先前创建的 MVP，45 个应用。
每项结果都由人工编写的浏览器测试计划检查。

> **本页小结：**应用开发评测可覆盖从零创建、基于参考版本扩展和持续扩展自身产物。

### Task: library implementation｜任务：实现软件库
![原始幻灯片](slide-66.jpg)

Commit0: library scaffold with missing bodies such as `parse(…)` and `evaluate(…)`, plus documentation and tests → implement together → run integrated package tests.

Commit0：提供带有缺失函数体的库骨架，例如 `parse(…)` 与 `evaluate(…)`，并提供文档和测试；需要协同实现这些部分，再运行集成包测试。

ProgramBench: reference executable; probe inputs → observe outputs → new implementation matches observable behavior and is checked against the reference. Different internal designs can work. Sources: Commit0; ProgramBench.

ProgramBench：给定参考可执行程序；通过输入探测观察输出；新实现需匹配可观察行为，并与参考程序核对。内部设计可以不同。来源：Commit0、ProgramBench。

**本页小结：**库实现任务可依据项目骨架与集成测试，或依据参考程序的外部行为进行评估。

### Task: software maintenance｜任务：软件维护
![原始幻灯片](slide-67.jpg)

Figure a: Independent Task Evaluation (e.g., SWE-bench): issue → agent + repo snapshot → patch → test evaluation → result (fail/pass). Figure b: Continuous Task Evaluation (SWE-Milestone): task stream + task dependency + agent loop + evolving codebase; complete earlier milestones to unlock later tasks; test evaluation → result (fail/pass). Source: SWE-Milestone, 2026.

图 a：独立任务评估（如 SWE-bench）：议题 → 智能体与仓库快照 → 补丁 → 测试评估 → 通过或失败结果。
图 b：连续任务评估（SWE-Milestone）：任务流、任务依赖、智能体循环与持续演进的代码库；完成前面的里程碑后，才能解锁后续任务；各阶段通过测试评估。

**本页小结：**维护评测从独立议题扩展到依赖前序成果的连续任务。

### Task: test generation｜任务：生成测试

![原始幻灯片](slide-68.jpg)

Task inputs: `isValid` currently allows trailing newlines, but only alphanumeric characters should be accepted; codebase (Pre PR). Generated tests: `isValid("name\n") == False`, `isValid("name") == True`, `isValid("name") == False`. Results before / after PR: Fail → Pass; Pass → Pass; Fail → Fail. Source: Mündler et al., 2024 · SWT-Bench.

任务输入：
	`isValid` 当前允许尾部换行，但需求只允许字母和数字字符；
	同时提供 PR 前的代码库。
生成的测试:
	带换行的 `name` 应为假
	普通 `name` 应为真
	普通 `name` 应为假。
三者在 PR 前后分别为：
	失败 → 通过
	通过 → 通过
	失败 → 失败
最后一个测试是课件中展示的无效候选，不应视为正确断言

**本页小结：**测试生成关注新测试能否区分缺陷版与修复版，同时排除恒通过或恒失败的测试。

### Task: CI repair｜任务：修复 CI

![原始幻灯片](slide-69.jpg)

Observed build failure: runtime Node 16; package requires Node >=18; `npm ci: EBADENGINE`. Inspect the package’s supported runtime. Causally relevant change: `setup-node` configuration with `node-version: '20'`. Rerun install, build, and tests. Source: LCA CI Builds Repair, dataset revision `ebf12dad`.

观察到的构建失败：运行环境为 Node 16，包要求 Node >=18，`npm ci` 报 `EBADENGINE`。先检查包支持的运行时版本。
相关修改是把 `setup-node` 的 `node-version` 配置为 `20`。随后重新运行安装、构建和测试。

**本页小结：**CI 修复需要找出构建失败的因果原因，并重新执行要求的检查。

### Learning skills for new tasks｜学习新任务所需技能
![原始幻灯片](slide-70.jpg)

Find relevant code: search / dependencies. Implement functions: specification → code. Write bug tests: issue → executable check. Train policy: SFT or RL. Held-out tasks: new repositories, repair an issue, build a library, detect a new bug. Equal inference budget.

查找相关代码：搜索与依赖关系
实现函数：把规格转为代码
编写缺陷测试：把议题转为可执行检查

用监督微调或强化学习训练策略

在留出的新仓库任务上评估，包括修复议题、构建软件库和检测新缺陷，并保持推理预算相同。

**本页小结：**课件提出先训练若干基础能力，再用相同推理预算检查向新任务的迁移。

### Generating projects for coding practice｜生成用于编码练习的项目
![原始幻灯片](slide-71.jpg)
图示阶段：（1）提出项目 →（2）提出任务 →（3）建立仓库 →（4）生成单元测试 →（5）实现功能 →（6）面向特定能力调整。能力类别包括通过 API 调用解决问题、修复缺陷与议题、设计测试与复现议题，以及从零生成软件库。

**本页小结：**该流程从项目和任务提案出发，生成带仓库与测试的编码练习。

### Transferring training to new development tasks｜把训练迁移到新的开发任务

![原始幻灯片](slide-72.jpg)

| Task | Base 32B | Hybrid-Gym 32B |
|---|---:|---:|
| SWE-bench Verified · Repair | 7 | 32.4 |
| SWT-Bench Verified · Test generation | 9.01 | 16.86 |
| Commit0 Lite · Library building | 8.34 | 13.45 |

| 任务 | 基础 320 亿参数模型 | Hybrid-Gym 320 亿参数模型 |
|---|---:|---:|
| SWE-bench Verified · 修复 | 7 | 32.4 |
| SWT-Bench Verified · 测试生成 | 9.01 | 16.86 |
| Commit0 Lite · 软件库构建 | 8.34 | 13.45 |

Success (%), defined separately per task. Source: Hybrid-Gym, 2026 · selected 32B results. 成功率单位为百分比，各任务分别定义。来源：Hybrid-Gym，2026 年，选取的 320 亿参数模型结果。

**本页小结：**课件选取的三个任务中，Hybrid-Gym 模型的报告成功率都高于基础模型；各任务指标不可直接视为同一个尺度。

## Models that predict code behavior｜预测代码行为的模型
![原始幻灯片](slide-73.jpg)

Models that predict code behavior.

预测代码行为的模型。

**本页小结：**本页是“预测代码行为的模型”章节页。

### Choosing actions and predicting their effects｜选择动作并预测其影响

![原始幻灯片](slide-74.jpg)

History h: inspected code, tool results → policy π(a | h): choose to run test. Real environment: execute the test; observed assertion fails. World model p(o | h, a): predict the test result; prediction can be wrong. History also conditions the prediction.

历史 h 包含已检查的代码和工具结果；策略 π(a | h) 根据历史选择运行测试。真实环境执行测试后，观察到断言失败。世界模型 p(o | h, a) 根据历史和动作预测测试结果，但预测可能出错。历史信息也用于条件化预测。

**本页小结：**选择动作与预测结果是两个环节，模型预测需要与真实环境反馈区分。

### Predicting execution: shared references｜预测执行：共享引用

![原始幻灯片](slide-75.jpg)

Predict the next state: `items = [1]`; `alias = items`; `alias.append(2)`; `result = len(items)`. What are `items` and `result`? True execution: `items = [1, 2]`; `alias = [1, 2]`; `result = 2`. Wrong prediction: treating `alias` as a copy.

预测下一状态：`items` 初始为 `[1]`，`alias` 引用同一个列表，向 `alias` 追加 2 后求 `items` 的长度。`items` 和 `result` 会是什么？真实执行后，`items` 与 `alias` 都是 `[1, 2]`，`result` 为 2。错误预测是把 `alias` 当作副本。

**本页小结：**正确预测执行必须处理别名与共享可变对象。

### When predictions help an agent｜预测何时能帮助智能体

![原始幻灯片](slide-76.jpg)

Two repairs: A = correct patch; B = wrong patch. Predict test outcomes: model says A fails, B passes. Wrong decision: choose B, discard A. Illustrative mistake. Run both candidates to check the model’s judgment. Compare task success AND total latency / tokens / tool calls.

有两个修复候选：A 是正确补丁，B 是错误补丁。模型却预测 A 测试失败、B 测试通过，于是错误地选择 B 并丢弃 A。这是示意错误。可运行两个候选来检查模型判断；比较时应同时看任务成功率，以及总延迟、词元和工具调用次数。

**本页小结：**预测只有在改善决策或成本时才有价值，错误预测可能让智能体选错补丁。

### Learning from program execution｜从程序执行中学习

![原始幻灯片](slide-77.jpg)

Pre-training: general pre-training, 8T tokens, 8k context → code world modeling mid-training, 5T tokens, 131k context → CWM pretrained. Post-training: supervised fine-tuning for instruction and reasoning, 100B tokens, 32k context → CWM sft; joint reinforcement learning for agentic and reasoning, 172B tokens, 131k context → CWM. Source: FAIR CodeGen Team et al., 2025 · CWM.

预训练：通用预训练使用 8 万亿词元、8k 上下文；随后进行代码世界建模中期训练，使用 5 万亿词元、131k 上下文，得到预训练版 CWM。后训练：指令与推理的监督微调使用 1000 亿词元、32k 上下文，得到 CWM sft；智能体与推理的联合强化学习使用 1720 亿词元、131k 上下文，得到 CWM。来源：FAIR CodeGen Team 等，2025 年，CWM。

**本页小结：**图示把程序执行相关学习放入从预训练到联合强化学习的训练流程。

### Building and using simulators｜构建并使用模拟器

![原始幻灯片](slide-78.jpg)

Trajectories collected from the environment + environment and task description + large language model → code generation with GIF-MCTS → candidate Code World Model → validate Code World Model. Can predict correctly? No → feedback on wrong predictions → generate again. Yes → planning with the Code World Model. Source: Dainese et al., 2024 · Code World Models / GIF-MCTS.

从环境收集轨迹，并结合环境与任务描述、大语言模型，通过 GIF-MCTS 生成代码，形成候选代码世界模型，再验证该模型。若预测错误，就反馈错误并继续生成；若预测正确，就用代码世界模型进行规划。来源：Dainese 等，2024 年，Code World Models / GIF-MCTS。

**本页小结：**课件图示用真实轨迹检查生成的模拟器，再把通过检查的模型用于规划。

### Open questions about predicting code behavior｜关于预测代码行为的开放问题

![原始幻灯片](slide-79.jpg)

Better decisions? Measure prediction errors and task success on the same problems. Lower cost? Include latency, tokens, and real environment calls.

决策更好吗？应在同一批问题上同时衡量预测误差与任务成功率。成本更低吗？需要计入延迟、词元和真实环境调用。

New settings? Hold out programs, dependencies, and environments. When to execute? Vary the fallback threshold and measure failures as well as savings.

能适用于新场景吗？应留出未见过的程序、依赖和环境。何时真正执行？应改变回退阈值，并同时衡量失败与节省的成本。

**本页小结：**代码行为预测仍需在决策质量、总成本、泛化和执行时机上接受检验。

## Conclusion｜结论

### Designing a coding agent｜设计编码智能体
![原始幻灯片](slide-81.jpg)

Code models: pre-training, mid-training, and RL from execution rewards. Agentic coding: localize, edit, and verify with the right tools. Agent training: runnable tasks, repair rewards, and diverse harnesses.

代码模型：预训练、中期训练，以及基于执行奖励的强化学习。智能体式编码：使用合适工具进行定位、编辑和验证。智能体训练：可运行任务、修复奖励与多样化执行框架。

Frontend development: browser interaction and visual verification. Broader development: localization, apps, libraries, maintenance, tests, and CI. Code-behavior prediction: learned models that support execution and planning.

前端开发：浏览器交互与视觉验证。更广泛的开发：代码定位、应用、软件库、维护、测试与 CI。代码行为预测：用学习得到的模型辅助执行与规划。

**本页小结：**课程把模型训练、仓库级工作循环、任务评估和代码行为预测汇总为编码智能体设计要点。





# Coding LLM 训练相关

## Coding agents｜编码智能体

### Agents for Coding and Software Development｜面向编码与软件开发的智能体

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-01.jpg)

Graham Neubig · Language Technologies Institute · Carnegie Mellon University. From code completion to software engineering.

Graham Neubig · 语言技术研究所 · 卡内基梅隆大学。从代码补全到软件工程。

**本页小结：**课程主题是编码智能体及其向软件工程任务的扩展。

### Coding agents｜编码智能体

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-02.jpg)

1. Writes code — single completion. 2. Modifies repositories — modify multiple files. 3. Performs development — full software lifecycle.

2. 编写代码——完成单次补全。2. 修改代码仓库——改动多个文件。3. 执行开发工作——覆盖完整的软件生命周期。

**本页小结：**课件把编码智能体的任务范围分为代码生成、仓库修改和完整开发工作。

### Three ingredients｜三个要素

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-03.jpg)

Prompt · Tools · LLM.

提示词 · 工具 · 大语言模型。

**本页小结：**课件用提示词、工具和大语言模型概括编码智能体的三个组成要素。

## Models that write code｜编写代码的模型
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-04.jpg)

Models that write code.

编写代码的模型。

**本页小结：**本页是“编写代码的模型”章节页。

### Writing code from a prompt｜根据提示词编写代码

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-05.jpg)

Language — syntax · APIs · idioms. Editing — condition on both sides. Reasoning — specification → behavior.

语言——语法、API 与惯用法。编辑——同时利用待编辑位置两侧的上下文。推理——从规格要求推导行为。

**本页小结：**代码生成需要掌握语言、利用编辑上下文，并把需求转成程序行为。

### Training a coding model｜训练编码模型

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-06.jpg)

Pre-training — large corpora including code. Mid-training — code mixtures · longer contexts. RL post-training — reasoning · execution rewards.

预训练——使用包含代码的大规模语料。中期训练——调整代码数据混合与更长的上下文。强化学习后训练——训练推理，并利用执行结果作为奖励。

**本页小结：**课件以预训练、中期训练和强化学习后训练组织编码模型的训练过程。

### Pre-training: learning from code and text｜预训练：从代码与文本中学习

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-07.jpg)

Mix sources: web text, technical prose, mathematics, source code, and documentation. Preserve structure: indentation, file boundaries, APIs, and text–code relationships. Evaluate during training: held-out loss by domain + functional coding tasks.

混合来源：网页文本、技术文章、数学、源代码和文档。保留结构：缩进、文件边界、API，以及文本与代码之间的关系。训练期间评估：按领域统计留出数据的损失，并使用功能性编码任务。

$\mathcal{L}_{LM}=-\mathbb{E}_{x\sim D_{mix}}\sum_t\log p_\theta(x_t\mid x_{<t})$. Source: Groeneveld et al., 2024 · OLMo, §2.

公式表示在混合数据分布上最小化下一词元预测的负对数似然。来源：Groeneveld 等，2024 年，OLMo，第 2 节。

**本页小结：**预训练同时涉及数据来源、代码结构保留和分领域评估。

### Pre-training: choosing and cleaning data｜预训练：选择与清洗数据

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-08.jpg)

Filter by language and source: remove generated dumps, broken encodings, and low-value repetition. Deduplicate: forks, vendored libraries, near-identical files, and copied solutions.

按语言和来源过滤：移除生成的数据转储、损坏的编码和低价值重复内容。去重：处理仓库分叉、内置的第三方库、近乎相同的文件以及复制的解答。

Control provenance: record licenses, source dates, opt-outs, and sensitive-data filtering. Prevent leakage: split by repository or problem family; decontaminate evaluation tasks. Source: StarCoder, data selection, filtering, and decontamination.

控制数据来源：记录许可证、来源日期、退出使用声明，以及敏感数据过滤情况。防止数据泄漏：按仓库或题目家族划分数据，并对评测任务去污染。来源：StarCoder 的数据选择、过滤和去污染资料。

**本页小结：**课件强调去重、来源记录和评测去污染是代码数据准备的一部分。

### Pre-training: splitting code into tokens｜预训练：将代码切分为词元

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-09.jpg)

Learn code-aware subwords: byte-level BPE on code + prose; identifiers can span tokens. Preserve whitespace: spaces, tabs, and newlines carry syntax and literal content. Compress frequent runs: merge whitespace into tokens instead of spending one token per space.

学习适应代码的子词：对代码和文章文本使用字节级 BPE；一个标识符可能跨越多个词元。保留空白字符：空格、制表符和换行承载语法与字面内容。压缩连续空白：把空白序列合并进词元，避免每个空格都占一个词元。

Source: `if·ready:↵····return·value↵`. Tokens: `if | ·ready | : | ↵··· | ·return | ·value | ↵`. Actual StarCoder2 split; “·” = space, “↵” = newline, “|” = token boundary. Sources: StarCoder §5.3; Chen et al., 2021; StarCoder2 tokenizer.

原代码及词元示例如上。图例中“·”表示空格，“↵”表示换行，“|”表示词元边界；这是课件展示的 StarCoder2 实际切分。来源：StarCoder 第 5.3 节、Chen 等 2021 年的空白序列词元研究、StarCoder2 分词器。

**本页小结：**代码分词既要保留具有语义的空白，也要控制其词元成本。

### Pre-training on a large code corpus｜在大规模代码语料上预训练

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-10.jpg)

StarCoderBase: 15.5B parameters; 1T tokens; 80+ languages; source, issues, commits, notebooks. Most languages improve with more tokens. Horizontal: training tokens (billions). Vertical: pass@1. Each curve: one language. Source: Li et al., 2023 · StarCoder.

StarCoderBase：155 亿参数；1 万亿词元；80 多种语言；数据包括源代码、议题、提交和笔记本。课件图表显示，多数语言会随训练词元增加而提升。横轴为训练词元数（十亿），纵轴为 pass@1，每条曲线代表一种语言。来源：Li 等，2023 年，StarCoder。

**本页小结：**课件用 StarCoderBase 图表展示代码语料规模与多语言 pass@1 的关系。

### Mid-training: adding more code｜中期训练：增加代码数据

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-11.jpg)

Continue language-model training: increase code exposure while retaining text and math. Choose the mixture empirically: compare code gains with general-capability retention.

继续训练语言模型：增加代码接触量，同时保留文本和数学数据。通过实验选择数据配比：比较编码能力收益与通用能力保留情况。

Code Llama: Llama 2 → 500B additional tokens for 7B / 13B / 34B models. Then extend context: train on related files and longer sequences with suitable positions. Source: Rozière et al., 2023 · Code Llama, §2.

Code Llama：以 Llama 2 为起点，针对 70 亿、130 亿和 340 亿参数模型追加 5000 亿词元。随后扩展上下文：使用相关文件和更长序列训练，并采用合适的位置处理方法。来源：Rozière 等，2023 年，Code Llama，第 2 节。

**本页小结：**中期训练增加代码比例，并考虑通用能力与长上下文能力。

### Mixing code, text, and math｜混合代码、文本与数学数据

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-12.jpg)

| Code / text / math | Common code | MATH | MMLU |
|---|---:|---:|---:|
| 100 / 0 / 0 | 49.8 | 10.3 | 23.8 |
| 70 / 20 / 10 | 48.3 | 33.2 | 62.9 |

| 代码 / 文本 / 数学配比 | 常见代码任务 | MATH | MMLU |
|---|---:|---:|---:|
| 100 / 0 / 0 | 49.8 | 10.3 | 23.8 |
| 70 / 20 / 10 | 48.3 | 33.2 | 62.9 |

Source: Hui et al., 2024 · Qwen2.5-Coder, Table 3 (selected columns). 来源：Hui 等，2024 年，Qwen2.5-Coder，表 3（选取列）。

**本页小结：**表中混入文本与数学数据的配置在 MATH、MMLU 上更高，但常见代码任务指标略低。

### Mid-training: handling longer inputs｜中期训练：处理更长输入

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-13.jpg)

`types.py` → `worker.py` → `caller.py`: `Result.value can be None` → propagates `Result` → complete the null check.

`types.py` → `worker.py` → `caller.py`：`Result.value` 可能为 `None` → `Result` 在文件间传递 → 在调用处补全空值检查。

Coherent sequences: related files, paths, and cross-file dependencies. Positions + length: Qwen2.5-Coder trains at 8K → 32K; YaRN enables 128K. Validate: cross-file completion, infilling, and short-context retention. Source: Qwen2.5-Coder §3.2.2; see also Lecture 3.

连贯序列：包含相关文件、路径和跨文件依赖。位置与长度：Qwen2.5-Coder 的训练长度从 8K 扩至 32K；YaRN 支持 128K。验证：检查跨文件补全、填空和短上下文能力的保留。来源：Qwen2.5-Coder 第 3.2.2 节；另见第 3 讲。

**本页小结：**长上下文训练需要呈现真实的跨文件关系，并验证扩长后的能力。

### Infilling: using code before and after a gap｜代码填空：利用空缺前后的代码

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-14.jpg)

Fill the return-type annotation. The body is to the right of the hole. Use both sides to propose the span. The suffix supplies evidence for `bool`.

补全返回类型标注。函数体位于空缺的右侧。利用空缺两边的内容生成待填片段。后缀为 `bool` 这一答案提供证据。

```python
def is_positive(x: int) -> ____:
    return x > 0

def is_positive(x: int) -> bool:
    return x > 0
```

以上代码分别是带空缺的函数和补全后的函数。Source: Fried et al. · InCoder, §2 and §4 · illustrative example. 来源：Fried 等，InCoder，第 2、4 节；示意例子。

**本页小结：**代码填空可以利用空缺右侧的函数体推断返回类型。

### Infilling: marking and predicting gaps｜代码填空：标记并预测空缺

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-15.jpg)

Original: `prefix span suffix`. Training: `prefix [M0] suffix [M0] span [END]`. Inference: `prefix [M0] suffix [M0] → generate span`.

原始序列：前缀、待填片段、后缀。训练序列：前缀、空缺标记、后缀、相同标记、待填片段、结束标记。推理时：给出前缀、空缺标记和后缀，让模型生成待填片段。

One or more holes: distinct sentinels associate each span with its location. Zero-shot edits: complete code, infer types, generate comments, rename variables. Source: Fried et al. · InCoder (2022 preprint; ICLR 2023), §2 and §4.

一个或多个空缺：用不同的哨兵标记关联片段与位置。零样本编辑任务：补全代码、推断类型、生成注释和重命名变量。来源：Fried 等，InCoder（2022 年预印本；ICLR 2023），第 2、4 节。

**本页小结：**特殊标记让模型在训练和推理时定位并生成空缺片段。

### Infilling: the value of right context｜代码填空：右侧上下文的价值

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-16.jpg)

Completed functions passing tests (%):

| Inference method | Suffix used for | Single-line | Multi-line |
|---|---|---:|---:|
| Left-to-right · 1 candidate | Not used | 48.2% | 24.9% |
| Left-to-right · 10 candidates | Reranking only | 54.9% | 28.2% |
| Causal-masked infilling | Generation | 69.0% | 38.6% |

通过测试的补全函数占比：

| 推理方法 | 后缀的用途 | 单行 | 多行 |
|---|---|---:|---:|
| 从左到右，1 个候选 | 不使用 | 48.2% | 24.9% |
| 从左到右，10 个候选 | 仅用于重排序 | 54.9% | 28.2% |
| 因果掩码填空 | 用于生成 | 69.0% | 38.6% |

Source: Fried et al. · InCoder, §4.1 · HumanEval-derived infilling tasks. 来源：Fried 等，InCoder，第 4.1 节，基于 HumanEval 构造的填空任务。

**本页小结：**该表中直接在生成时使用右侧上下文的填空方法表现最高。

### Infilling: preserving code completion｜代码填空：保留代码补全能力

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-17.jpg)

Pass@1 · matched 52B-token training budget:

| Training objective | HumanEval | MBPP |
|---|---:|---:|
| Left-to-right language modeling | 6.0% | 8.9% |
| Causal masking | 8.0% | 10.9% |

在相同的 520 亿词元训练预算下，pass@1 结果为：

| 训练目标 | HumanEval | MBPP |
|---|---:|---:|
| 从左到右语言建模 | 6.0% | 8.9% |
| 因果掩码 | 8.0% | 10.9% |

Source: Fried et al. · InCoder, §5 · objective ablation; related scaling study: Bavarian et al., 2022. 来源：Fried 等，InCoder，第 5 节，训练目标消融；相关规模研究：Bavarian 等，2022 年。

**本页小结：**课件表中的因果掩码目标在两项补全评测上均高于从左到右目标。

### Beyond infilling: more ways to learn from code｜填空之外：从代码学习的其他方式

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-18.jpg)

Commit diffs: before + message → after / diff. Muennighoff et al., 2023 · OctoPack. Diagnostics: broken code + error → repair. Yasunaga & Liang, 2020 · DrRepair.

提交差异：修改前代码与提交消息 → 修改后代码或差异。来源：Muennighoff 等，2023 年，OctoPack。诊断信息：有缺陷的代码与报错 → 修复。来源：Yasunaga 与 Liang，2020 年，DrRepair。

Tests: program + test outcomes → reward. Le et al., 2022 · CodeRL. Execution traces: program → executed lines + states. Liu et al., 2023 · CodeExecutor.

测试：程序与测试结果 → 奖励。来源：Le 等，2022 年，CodeRL。执行轨迹：程序 → 已执行的代码行与状态。来源：Liu 等，2023 年，CodeExecutor。

**本页小结：**提交差异、错误诊断、测试结果和执行轨迹都可提供代码学习信号。

## Evaluating Generated Code｜评估生成的代码
![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-19.jpg)

Evaluating Generated Code.

评估生成的代码。

**本页小结：**本页是“评估生成的代码”章节页。

### Comparing with a reference solution｜与参考解比较

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-20.jpg)

Exact match: does generated code reproduce the reference? BLEU-4: measure token n-gram overlap, with a brevity penalty.

精确匹配：生成代码是否复现参考代码？BLEU-4：衡量词元 n 元组重叠，并包含简短惩罚。

| Integer x: is it positive? | Code | Behavior |
|---|---|---|
| Reference | `return x > 0` | Specification |
| Small textual change | `return x >= 0` | Wrong at x = 0 |
| Different expression | `return not (x <= 0)` | Equivalent for integers |

| 整数 x 是否为正数？ | 代码 | 行为 |
|---|---|---|
| 参考解 | `return x > 0` | 符合规格 |
| 文本上只有小改动 | `return x >= 0` | 当 x = 0 时错误 |
| 不同表达式 | `return not (x <= 0)` | 对整数而言等价 |

Sources: Yin & Neubig, ACL 2017, §5.1; Ren et al., 2020, CodeBLEU. 来源：Yin 与 Neubig，ACL 2017，第 5.1 节；Ren 等，2020 年，CodeBLEU。

**本页小结：**文本相似度不能直接代表代码行为是否正确。

### Comparing code structure｜比较代码结构

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-21.jpg)

Weighted N-Gram Match · Syntactic AST Match · Semantic Data-flow Match. CodeBLEU = α · N-Gram Match (BLEU) + β · Weighted N-Gram Match + γ · Syntactic AST Match + δ · Semantic Data-flow Match.

加权 N 元组匹配 · 语法抽象语法树匹配 · 语义数据流匹配。CodeBLEU 由 BLEU 的 N 元组匹配、加权 N 元组匹配、语法树匹配和语义数据流匹配加权组成。

Figure labels: Machine translation; Reference (human) translation. Source: Ren et al., 2020 · CodeBLEU · original overview figure.

图中标签：机器翻译；参考（人工）翻译。来源：Ren 等，2020 年，CodeBLEU 的原始概览图。图内代码与较小的树节点保留在原图中。

**本页小结：**CodeBLEU 在文本匹配之外加入语法结构和数据流信息。

### Comparing learned code representations｜比较学习得到的代码表示

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-22.jpg)

CodeBERTScore: encode prompt + each code snippet; compare contextual token vectors; best matches → precision / recall → F-score. Source: Zhou et al., EMNLP 2023 · CodeBERTScore · original similarity heatmap.

CodeBERTScore：将提示词和每段代码编码；比较具有上下文信息的词元向量；依据最佳匹配计算精确率与召回率，再计算 F 分数。来源：Zhou 等，EMNLP 2023，CodeBERTScore 的原始相似度热图。

**本页小结：**该方法用学习到的词元表示比较代码，而非只比较表面字符串。

### Checking behavior by running code｜通过运行代码检查行为

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-23.jpg)

Candidate: `is_positive(x): return x >= 0`. Test cases: inputs −1, 0, 1; expected F, F, T. Run code in an isolated runtime with time and memory limits.

候选代码：`is_positive(x): return x >= 0`。测试用例输入为 −1、0、1，预期分别为假、假、真。在限制时间与内存的隔离环境中运行代码。

| Input | Actual | Expected |
|---:|:---:|:---:|
| −1 | F | F |
| 0 | T | F |
| 1 | T | T |

| 输入 | 实际结果 | 预期结果 |
|---:|:---:|:---:|
| −1 | 假 | 假 |
| 0 | 真 | 假 |
| 1 | 真 | 真 |

Fail: zero is not positive. Source: Chen et al., 2021 · functional evaluation · classroom example. 失败原因：零不是正数。来源：Chen 等，2021 年，功能性评估；课堂示例。

**本页小结：**执行测试能发现 `>= 0` 在零这个边界值上的语义错误。

### Benefits and limits of execution checks｜执行检查的收益与局限

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-24.jpg)

| Benefit | Disadvantage / limit |
|---|---|
| Accepts different correct implementations | Finite tests can miss incorrect behavior |
| Detects semantic errors through execution | Needs trusted tests, dependencies, and isolated execution |
| Matches observed behavior | Requires time and a stable execution environment |

| 收益 | 缺点或局限 |
|---|---|
| 接受不同但正确的实现 | 有限的测试可能遗漏错误行为 |
| 通过执行发现语义错误 | 需要可信的测试、依赖和隔离执行环境 |
| 对照实际观察到的行为 | 耗时且需要稳定的执行环境 |

Sources: Chen et al., 2021, functional evaluation; Liu et al., 2023, EvalPlus / test adequacy. 来源：Chen 等，2021 年，功能性评估；Liu 等，2023 年，EvalPlus 与测试充分性。

**本页小结：**执行检查能评估行为，但结论受测试覆盖和运行环境限制。

### Evaluating functions and full programs｜评估函数与完整程序

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-25.jpg)

HumanEval: 164 Python functions; docstring → completion; hidden unit tests. CodeContests: competitive problems, including Codeforces; statement → full program; compile + test. Sources: HumanEval; CodeContests / AlphaCode.

HumanEval：164 个 Python 函数；由文档字符串生成补全；使用隐藏单元测试。
CodeContests：竞赛编程题目，包括 Codeforces；由题目描述生成完整程序；编译并测试。来源：HumanEval；CodeContests / AlphaCode。

**本页小结：**函数补全和完整程序生成需要不同形式的输入与执行评测。

### Success across multiple attempts｜多次尝试的成功率

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-26.jpg)

pass@k: probability that at least one of k sampled programs passes all tests. Figure axes: non-embedding parameters; pass rate. Curves compare Codex and Codex-S with different sampling / selection settings. Source: Chen et al., 2021 · HumanEval.

pass@k：从 k 个采样程序中，至少有一个通过全部测试的概率。图表横轴为非嵌入参数量，纵轴为通过率；曲线比较不同采样和筛选设置下的 Codex 与 Codex-S。来源：Chen 等，2021 年，HumanEval。

**本页小结：**pass@k 衡量多次采样中至少一次成功的机会，和单次成功率不同。

### Non-functional requirements｜非功能性需求

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-27.jpg)

Existing program: “Make this code faster” → Code LM: edit the code → Revised program: same outputs; less time. How is the requested improvement checked?

现有程序收到“让这段代码更快”的要求 → 代码模型编辑代码 → 修改后的程序应保持相同输出，同时耗时更少。如何验证所要求的改进？

Runtime efficiency: run tests + time execution; score: speedup. Latency / resource use: compare reference edits; score: DiffBLEU. Maintainability / security: static checks + edit match; score: CodeQL × DiffBLEU. Source: Singhal et al., 2024 · NoFunEval · 397 code-editing tasks.

运行效率：运行测试并计时；指标为加速比。延迟或资源使用：与参考修改比较；指标为 DiffBLEU。可维护性或安全性：静态检查加编辑匹配；指标为 CodeQL × DiffBLEU。来源：Singhal 等，2024 年，NoFunEval 的 397 个代码编辑任务。

**本页小结：**非功能性改进必须同时保持行为，并按目标选择相应的检查方法。

### Learning from test results｜从测试结果中学习

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-28.jpg)

Sample responses: problem → reasoning + final code. Run tests: execute final code; pass / fail → reward. Update model: make rewarded responses more likely. Sample again with the updated model. Source: Luo et al., 2025 · DeepCoder · execution-reward RL.

采样回答：由问题生成推理过程与最终代码。运行测试：执行最终代码，将通过或失败转为奖励。更新模型：提高获得奖励的回答出现的概率。再用更新后的模型继续采样。来源：Luo 等，2025 年，DeepCoder 的执行奖励强化学习。

**本页小结：**该训练循环把代码执行结果用于模型更新。

### Reasoning toward a solution｜推理得到解法

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-29.jpg)

Compute 1 + … + n, for 0 ≤ n ≤ 10¹². Iterate: add every integer, `sum(range(n + 1))` — too slow at large n. Pair endpoints: derive formula; check 0, 1, `n * (n + 1) // 2` — correct and efficient. Recall a formula: mistranscribe the expression, `n * (n - 1) // 2` — wrong already at n = 1.

计算 1 + … + n，其中 0 ≤ n ≤ 10¹²。逐项迭代：把每个整数相加，代码为 `sum(range(n + 1))`，在 n 很大时太慢。首尾配对：推导公式并检查 0、1，得到 `n * (n + 1) // 2`，正确且高效。凭记忆套公式：把表达式抄错成 `n * (n - 1) // 2`，在 n = 1 时就出错。

**本页小结：**推导并检查边界值，既能改善效率，也能避免记错公式。

### Coding accuracy after reinforcement learning｜强化学习后的编码准确率

![原始幻灯片](学习笔记/02%20Agent%20AI系统课程/0%20CMU%20Agent%20AI/06%20Coding%20Agent/lecture-06-coding-agents-images/slide-30.jpg)

16K → 32K: response-token limit during RL (K = 1,000 tokens). ★ / 64K: more tokens at evaluation, no further RL. Orange dashed line: o3-mini. Figure: LiveCodeBench coding accuracy across training steps. Source: Luo et al., 2025 · DeepCoder · LiveCodeBench coding tasks.

16K → 32K：强化学习期间的回答词元上限（K = 1000 词元）。星标 / 64K：仅在评估时允许更多词元，没有继续进行强化学习。橙色虚线代表 o3-mini。图表显示训练步数与 LiveCodeBench 编码准确率的关系。来源：Luo 等，2025 年，DeepCoder 的 LiveCodeBench 编码任务。

**本页小结：**课件图区分了强化学习期间的词元上限调整与评估时额外增加词元。
