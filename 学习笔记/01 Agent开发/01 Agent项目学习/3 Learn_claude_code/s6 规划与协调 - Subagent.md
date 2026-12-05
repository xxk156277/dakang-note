Subagent Context Isolation

- Subagent 用独立 messages[], 不污染主对话。
- **Harness 层**: 子 Agent — 上下文隔离, 注意力不漂移。

### 解决了什么问题

如果 Agent 追踪了 60 个文件，进行了 120 轮问答，那 Agent 越来越健忘，不记得最开始的问题

可以理解为，推动一个项目时，某个模块交给同事，你只需要关心接个这个模块的结论即可


### 解决方案

新增一个task工具，spawn一个子agent，拥有全新的`message[]`，跑自己的循环，并将结果摘要返回给父agent

>子agent没有task工具，而且仍然经过权限hook

### task工具

```js
{
	"name": "task",
	"description": `
		Launch a subagent to handle a complex subtask. 
		Returns only the final conclusion.
	`,
	"input_schema": {
		"type": "object",
		"properties": { 
			"description": { "type": "string" } 
		},
		"required": ["description"]
	}
}
```

### 特点
| 决策      | 选择                             | 原因                           |
| ------- | ------------------------------ | ---------------------------- |
| 上下文隔离   | 全新 `messages[]`                | 子 Agent 的中间过程不污染主 Agent 的上下文 |
| 只回传结论   | `extract_text(last_message)`   | 不是回传整个 messages 列表           |
| 禁止递归    | 子 Agent 无 task 工具              | 防止子 Agent 再 spawn 新的子 Agent  |
| 安全策略不跳过 | 子 Agent 工具调用也走 PreToolUse hook | 上下文隔离不代表权限隔离                 |