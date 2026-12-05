
Agent = 大模型 + 工具  + 上下文&记忆 + 规划 + 状态 + 安全护栏 + 循环机制

### Agent的最小核心模块

1. LLM核心：负责决策
2. 系统Prompt：定义角色、行为、规则和约束
3. 工具系统：工具注册、调用、管理、错误处理
4. 上下文和记忆：管理上下文，找到最好的上下文
5. 状态：message、todo、todo执行情况、checkpoint等
6. 规划模块：复杂任务拆解
7. 控制机制：控制循环、步数、权限、成本、人工确认等
8. Trace：细节上报

> 控制机制就是工程化内容，比如：
> 工具白名单、权限控制、错误处理、token成本控制、trace记录、human in the loop等

### Agent模式

1. 推理模式：Cot、Tot、Got
2. Agent设计范式：ReAct、Plan&Execute、Reflection
3. Agent架构：单Agent、Multi Agent

> 工程上，ReAct 和 Plan&Execute 经常组合使用，Plan&Execute 负责整体规划，每个子Task可以ReAct来行动；
> 工程上，Plan&Execute还可以做到高级Agent进行规划，低级Agent进行执行；


怎么选择Agent模式？

1. 材料证据齐全，需要推导 -> 思维链 Cot
2. 结果会随着工具内容而改变 -> ReAct
3. 复杂任务但是步骤清晰 -> Plan
4. 高风险 -> Reflection
5. 需要多视角或者任务拆分隔离性好 -> multiAgent

### workflow

![[10 Pasted image 20261012163035.png]]
### 状态

用户目标、当前对话内容、todo内容、执行到哪里了、推理第几步了、某个工具调用几次了


