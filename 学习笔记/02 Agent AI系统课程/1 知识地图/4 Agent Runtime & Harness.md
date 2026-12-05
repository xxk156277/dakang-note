```
Runtime 更关注任务怎么执行、调度和恢复；
Harness 更关注如何把模型放进一套受控的工具、环境、约束和反馈闭环里完成任务。

这一部分是我现在觉得最值得重点学的。

State / Sandbox / Tool / Permission / Async Task 
Streaming / Concurrency / Timeout / Retry / 
Idempotency / Recovery / Verification

真正到了生产环境，问题会变成： 

	Tool 超时怎么办？
	有副作用的 Tool 能不能 Retry？
	Agent 跑十分钟，中间断线怎么办？
	页面刷新以后任务怎么恢复？
	Sub-Agent 怎么隔离？
	代码、文件、Shell 怎么安全执行？

Demo 能跑起来只是第一步。 怎么让 Agent 稳定地跑起来，才是真正的工程问题。
```
