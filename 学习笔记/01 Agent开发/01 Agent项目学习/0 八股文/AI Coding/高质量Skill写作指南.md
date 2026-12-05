---
tags:
  - skill
  - claude-code
  - ai-coding
  - 学习笔记
created: 2026-05-19
updated: 2026-05-19
---

# 高质量 Skill 写作指南

> 基于 Anthropic 官方 skill 示例（skill-creator、frontend-design、claude-md-improver、writing-hookify-rules 等）的系统学习笔记。

---

## 一、Skill 是什么？

Skill 是 Claude Code 的**可复用能力包**。当用户请求与 skill 的 description 匹配时，Claude 自动加载该 skill 的指令来增强响应。

| 类型 | 触发方式 | 用途 |
|------|---------|------|
| **Skill** | Claude 自动 + 用户可手动 `/skill名` | 知识注入、工作流指导 |
| **Command** | 用户手动 `/命令` | 快捷操作 |
| **Agent** | Claude spawn 子代理 | 并行执行、专业审查 |

---

## 二、Skill 的文件结构（解剖）

```
skill-name/
├── SKILL.md           # 核心文件（必需）
│   ├── YAML frontmatter
│   └── Markdown 指令
└── 可选资源
    ├── scripts/       # 可执行脚本（确定性/重复任务）
    ├── references/    # 按需加载的参考文档
    ├── agents/        # 子代理指令
    └── assets/        # 模板、图标、字体等输出资源
```

### 三级渐进加载（Progressive Disclosure）

| 层级 | 内容 | 加载时机 | 大小建议 |
|------|------|---------|---------|
| **1. Metadata** | name + description | 始终在上下文 | ~100 词 |
| **2. SKILL.md body** | 主要指令 | skill 触发时 | <500 行 |
| **3. Bundled resources** | references/scripts/agents | 按需 | 无限制 |

> 核心原则：SKILL.md 保持精瘦，详细内容放进 references，脚本可执行而不必加载到上下文。

---

## 三、SKILL.md 核心写法

### 3.1 Frontmatter（元数据）

```yaml
---
name: my-skill                    # 必需：标识符
description: ...                  # 必需：触发描述（唯一触发机制！）
version: 1.0.0                    # 可选
argument-hint: <arg> [optional]   # 可选：命令行参数提示
allowed-tools: [Read, Glob]       # 可选：预授权工具
model: sonnet                     # 可选：指定模型
disable-model-invocation: true    # 可选：仅用户手动触发
user-invocable: false             # 可选：仅 Claude 自动触发
---
```

#### description 是核心——怎么写？

description 是 Claude **判断是否加载 skill 的唯一依据**，需要同时描述：

1.  skill 做什么
2.  **什么场景触发**（要具体、要 pushy）

```
❌ 太弱: "How to build a dashboard to display data."
✅ 更好: "How to build a fast dashboard to display data. Use this skill whenever 
   the user mentions dashboards, data visualization, metrics, or wants to display 
   any kind of data, even if they don't explicitly ask for a 'dashboard.'"
```

> Claude 天然倾向于 **under-trigger** skill，所以 description 要比你直觉上更主动、更具体。

### 3.2 Body（正文）的四种写作模式

#### 模式 A：极简设计指导型（如 frontend-design）

特点：不写死规则，而是解释 **"为什么"** + 给方向

```markdown
## Design Thinking

Before coding, understand the context and commit to a BOLD aesthetic direction:
- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick an extreme: brutally minimal, maximalist chaos...
- **Differentiation**: What makes this UNFORGETTABLE?

Then implement working code that is:
- Production-grade and functional
- Visually striking and memorable
```

**何时用**：创造力任务（设计、写作、策略）

#### 模式 B：结构化工作流型（如 claude-md-improver）

特点：分阶段、有检查清单、有输出模板

```markdown
## Workflow

### Phase 1: Discovery → [具体命令]
### Phase 2: Assessment → [评分表]
### Phase 3: Report → ALWAYS output before making changes
### Phase 4: Updates → [diff 格式]
```

**何时用**：多步骤分析/操作任务

#### 模式 C：技术参考型（如 writing-hookify-rules）

特点：速查表、正反示例、常见陷阱

```markdown
## Regex Basics
- `\s` - whitespace | `\d` - digit

## Common Pitfalls
❌ Too broad:  pattern: log
✅ Better:     pattern: console\.log\(|logger\.
```

**何时用**：技术操作/配置任务

#### 模式 D：决策框架型（如 claude-automation-recommender）

特点：用表格帮 Claude 在多种选项中做决策

```markdown
| Codebase Signal | Recommendation |
|-----------------|----------------|
| Uses React      | Playwright MCP |
| Has tests/      | Auto-test hook |
```

**何时用**：需要根据不同输入做出不同推荐

---

## 四、优秀 Skill 的 5 个核心原则

### 1. 解释 "为什么"，而非堆砌 "MUST"

```
❌ 差: "You MUST always use the format template. NEVER deviate."
✅ 好: "The format template ensures users can scan results quickly because 
   the structure is predictable. When you follow it, readers find what 
   they need in under 3 seconds."
```

> LLM 有很好的 Theory of Mind——理解原因 > 死记规则。如果你写了 ALL CAPS 的 ALWAYS/NEVER，反思一下是否可以用解释替代。

### 2. 保持 Prompt 精瘦

- 删掉没实际价值的内容
- 读实际运行的 transcript，看 skill 是否让模型浪费时间
- 每个指令都要能回答："删掉它，输出会变差吗？"

### 3. 泛化思维——不要过拟合测试用例

- skill 应该适用于**百万次**不同的使用场景
- 测试用例只是快速迭代的工具，不是 skill 的目标
- 如果某条指令只对你的测试有效，删掉它
- 尝试用隐喻、不同的工作模式来引导

### 4. 发现重复工作 → 打包成脚本

如果 3 个测试用例都让 agent 写了同一个 helper：

```
❌ 不打包：每次 Claude 重新发明轮子
✅ 打包：写一次放 scripts/，skill 直接调用
```

### 5. "领域分支"结构管理多框架

```
cloud-deploy/
├── SKILL.md         (通用工作流 + 选择逻辑)
└── references/
    ├── aws.md       (Claude 只加载相关的)
    ├── gcp.md
    └── azure.md
```

---

## 五、开发 Skill 的迭代循环

> 来自 skill-creator 的官方方法论

```
1. 明确意图 → 2. 写草稿 → 3. 跑测试 → 4. 评估 → 5. 改进 → 回到3
```

### 具体步骤

1. **访谈**：skill 做什么？何时触发？输出格式？边界情况？
2. **写草稿**：name + description + body
3. **跑测试**：3+ 个真实 prompt，同时跑 with-skill 和 without-skill
4. **评估**：定量（assertions）+ 定性（人工审查输出）
5. **改进**：泛化反馈 → 删减 → 解释原因 → 打包脚本
6. **优化 description**：用专门的触发测试集调优

### Description 优化的特殊流程

1. 创建 20 个 eval query（真触发 10 个 + 不应触发 10 个）
2. 关键在于 **near-miss**——不应触发的 query 应该"看起来像"但实际不属于该 skill
3. 用自动化脚本跑多轮优化，选 held-out test 上表现最好的 description

---

## 六、实战案例对比

| Skill | 行数 | 风格 | 核心亮点 |
|-------|------|------|---------|
| `frontend-design` | ~40 | 极简指导 | 大胆有态度、激发创造力、避免 AI 味 |
| `claude-md-improver` | ~180 | 结构化流程 | 阶段清晰、评分标准量化、有输出模板 |
| `writing-hookify-rules` | ~375 | 技术参考 | 速查表、正反示例、常见陷阱、可复制 |
| `skill-creator` | ~485 | 元技能 | 完整方法论、评估框架、迭代循环 |
| `claude-automation-recommender` | ~290 | 决策框架 | 表格驱动决策、多维度推荐 |

---

## 七、常见 Pitfalls & Checklist

### 避坑指南

- [ ] description 是否足够 pushy？（Claude 倾向 under-trigger）
- [ ] 是否解释了 **"为什么"** 而非只写 "MUST"？
- [ ] SKILL.md 是否在 500 行以内？超出就拆到 references
- [ ] 是否有**具体示例**（含正反对比）？
- [ ] 输出格式是否有明确的模板？
- [ ] 脚本是否已打包到 scripts/ 而非让 Claude 现场写？
- [ ] 多框架场景是否用了"领域分支"结构？
- [ ] 测试用例是否是**真实用户**会说的话？

### 动手时问自己

1. 这个 skill 被调用 10000 次后，每条指令还能站得住吗？
2. 删掉这条指令，输出会变差吗？
3. 新来的 Claude（没有上下文）只看 SKILL.md 能正确执行吗？

---

## 八、延伸学习

- 官方示例路径：`~/.claude/plugins/marketplaces/claude-plugins-official/plugins/`
- Anthropic Frontend Cookbook：[Prompting for Frontend Aesthetics](https://github.com/anthropics/claude-cookbooks)
- 重点研读：`skill-creator`、`frontend-design`、`claude-md-improver`、`hookify`

---

## 九、我的 Skill 想法

> 待补充：在学习过程中产生的 skill 创意

- [ ] ...
