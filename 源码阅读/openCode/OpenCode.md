

```mermaid
flowchart TD
    A[用户按 Tab 或指定 agent=plan] --> B[创建用户消息]

    B --> C[Agent.Service.get plan]
    C --> D{读取 plan Agent 配置}

    D --> D1[mode = primary]
    D --> D2[permission 权限规则]
    D --> D3[plan prompt]
    D --> D4[model / variant / options]

    D2 --> E[合并权限规则]
    E --> E1[默认权限 defaults]
    E --> E2[plan 专属权限]
    E --> E3[用户配置 permission]
    
    E2 --> P1[edit: deny]
    E2 --> P2[task.general: deny]
    E2 --> P3[plan_exit: allow]
    E2 --> P4[question: allow]
    E2 --> P5[计划文件路径允许写入]

    B --> F[SessionPrompt.prompt]
    F --> G[createUserMessage]
    G --> H[保存 agent=plan 的 User Message]
    H --> I[进入 SessionPrompt.runLoop]

    I --> J[读取当前 Session 消息]
    J --> K[获取 lastUser.agent]
    K --> L[Agent.Service.get plan]

    L --> M[SessionReminders.apply]
    M --> N{是否启用 experimentalPlanMode}

    N -->|否| O[追加 plan.txt 提醒]
    N -->|是| Q[追加 plan-mode.txt 系统提醒]

    O --> R[创建 Assistant Message]
    Q --> R

    R --> S[构建 SessionTools]
    S --> T[根据 Agent 权限解析工具]
    
    T --> T1[read]
    T --> T2[glob]
    T --> T3[grep]
    T --> T4[bash / shell]
    T --> T5[question]
    T --> T6[plan_exit]
    T --> T7[edit 被拒绝]

    T --> U[组装系统提示词]
    U --> U1[环境信息]
    U --> U2[项目指令]
    U --> U3[Skills]
    U --> U4[MCP 指令]
    U --> U5[Plan Mode 提示词]

    U --> V[调用模型]
    V --> W{模型是否调用工具}

    W -->|read / grep / glob| X[读取和分析代码]
    X --> V

    W -->|bash| Y[执行或请求 Bash 权限]
    Y --> V

    W -->|edit| Z[权限拒绝]
    Z --> V

    W -->|task general| AA[权限拒绝]
    AA --> V

    W -->|普通文本计划| AB[继续生成计划]
    AB --> V

    W -->|plan_exit| AC[调用 PlanExitTool]
    AC --> AD[读取计划文件位置]
    AD --> AE[向用户询问是否切换 build]

    AE -->|No| AF[抛出 Question.RejectedError]
    AF --> AG[留在 plan]

    AE -->|Yes| AH[创建 synthetic build 用户消息]
    AH --> AI[agent = build]
    AI --> AJ[提示：开始执行计划]
    AJ --> AK[下一轮进入 build 流程]
```