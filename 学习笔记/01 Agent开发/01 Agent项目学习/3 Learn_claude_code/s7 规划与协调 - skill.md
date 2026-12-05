- 通过 tool_result 注入, 不塞 system prompt。
- **Harness 层**: 知识 — 按需加载, 不堆满上下文。

### 问题

React 组件规范、一份 SQL 风格、一份 API 设计文档

### 解决

新增一个`load_skill`，启动时，把 skill 目录注入 System prompt 中，在运行是多注册一个工具加载完成内容。

两层设计：

| 层      | 位置          | 时机                                                                                      | 代价                        |
| ------- | ------------- | ----------------------------------------------------------------------------------------- | --------------------------- |
| 1. 目录 | system prompt | 启动时注入（harness 扫描 skills/）                                                        | ~100 tokens/skill，每轮都带 |
| 2. 内容 | tool_result   | Agent 调用 load_skill 时；SKILL.md 可指引后续的 read_file/bash 调用，用于按需访问额外资源 | ~2000 tokens/skill，按需    |

### 原理实现

#### 第一级：启动时注入目录

1. harness 启动时，会调用`_scan_skills()`，扫描系统的每个 skill 文件，记录 name 和 description，存入 `SKILL_REGISTRY` 字典；
2. `list_skills()`从注册表生成目录，加入的每轮的系统 prompt 中

```python
def build_system() -> str:
	catalog = list_skills()
	return (
		f"You are a coding agent at {WORKDIR}. "
		f"Skills available:\n{catalog}\n"
		"Use load_skill to get full details when needed."
	)
```

#### 第二级：load_skill

Agent 决定"我需要 SQL 风格指南"，调用 `load_skill("sql-style")`。通过注册表查找，不走文件路径，没有路径遍历风险。SKILL.md 内容通过 `tool_result` 注入，并可通过现有的 file 和 bash 工具进一步访问引用的 `references/`、`scripts/` 或 `assets/`。

