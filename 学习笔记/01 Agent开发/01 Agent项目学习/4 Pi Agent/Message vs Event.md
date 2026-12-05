Message = 对话数据
Event   = Message 产生过程中的通知

### 为什么需要Event

```text
你
你好
你好，
你好，我
你好，我是
你好，我是 Pi
你好，我是 Pi。
```

所以 Event 解决的是：
- TUI 实时渲染
- 中途取消
- 展示 Thinking
- 展示 Tool Call 参数生成过程
- 最终收集完整消息
- 统计生命周期

### pi-ai 定义 AssistantMessageEvent

```
start

text_start
text_delta
text_end

thinking_start
thinking_delta
thinking_end

toolcall_start
toolcall_delta
toolcall_end

done
error
```

每个事件都携带
delta   // 本次新增片段
partial // 截止目前的完整消息快照

### AgentEvent 生命周期

```text
agent_start
agent_end
turn_start
turn_end
message_start
message_update
message_end
tool_execution_start
tool_execution_update
tool_execution_end
```


### 如何转换

```
start => message_start


case "text_start":
case "text_delta":
case "text_end":
case "thinking_start":
case "thinking_delta":
case "thinking_end":
case "toolcall_start":
case "toolcall_delta":
case "toolcall_end":
		=> message_update

done 
error
	=> message_end
```

context.messages中的消息永远替换最后一条，而不是push

### Agent消费自己产生的事件
```js
private async processEvents(event: AgentEvent): Promise<void> {
	switch (event.type) {
		case "message_start":
			this._state.streamingMessage = event.message;
			break;

		case "message_update":
			this._state.streamingMessage = event.message;
			break;

		case "message_end":
			this._state.streamingMessage = undefined;
			this._state.messages.push(event.message);
			break;

		case "tool_execution_start": {
			const pendingToolCalls = new Set(this._state.pendingToolCalls);
			pendingToolCalls.add(event.toolCallId);
			this._state.pendingToolCalls = pendingToolCalls;
			break;
		}

		case "tool_execution_end": {
			const pendingToolCalls = new Set(this._state.pendingToolCalls);
			pendingToolCalls.delete(event.toolCallId);
			this._state.pendingToolCalls = pendingToolCalls;
			break;
		}

		case "turn_end":
			if (
				event.message.role === "assistant" && 
				event.message.errorMessage
			) {
				this._state.errorMessage = event.message.errorMessage;
			}
			break;

		case "agent_end":
			this._state.streamingMessage = undefined;
			break;
	}

	const signal = this.activeRun?.abortController.signal;
	if (!signal) {
		throw new Error("Agent listener invoked outside active run");
	}
	for (const listener of this.listeners) {
		await listener(event, signal);
	}
}
```