- _"没有计划的 agent 走哪算哪"_ — 先列步骤再动手，长任务更不容易漏项。
- **Harness 层**: 规划 — 让 Agent 在动手之前先想清楚。

### 解决了什么问题？

如果执行10个任务，执行完1-3个任务后，模型可能就开始即兴发挥

### 简单介绍

本质上是生成了一个任务列表，同时监听 LLM 每次执行的任务；设定一个阈值，如果超过阈值次数的循环，LLM 仍然没有执行任务列表中的任何一个任务，就会加急；

定义如下

每个任务有三个状态 - pending、in_progress、completed

```json
{
	"name": "todo_write",
	"description": "Create and manage a task list for your current coding session.",
	"input_schema": {
		"type": "object",
		"properties": {
			"todos": {
				"type": "array",
				"items": {
					"type": "object",
					"properties": {
						"content": { "type": "string" },
						"status": {
							"type": "string",
							"enum": ["pending", "in_progress", "completed"]
						}
					},
					"required": ["content", "status"]
				}
			},
			"required": ["todos"]
		}
	}
}
```

