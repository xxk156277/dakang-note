**结论：** 在 OpenCode V1 中，`todowrite` 是模型可选择调用的工具。模型生成 Todo 列表；宿主检查权限、按会话保存整份列表，再把工具结果交回模型。它**记录进度，不负责自动调度步骤**。

```mermaid
%% 中文说明：图中展示一次 todowrite 调用；模型可能选择不调用它。
flowchart TD
  A[用户提出任务] --> B[OpenCode 向模型提供 todowrite 工具]
  B --> C{模型是否调用}
  C -->|否| Z[继续普通对话或调用其他工具]
  C -->|是| D[提交整份 todos 列表]
  D --> E{权限检查}
  E -->|拒绝| F[记录工具错误]
  E -->|需要询问| G[等待用户决定]
  G -->|允许| H[Todo.update]
  G -->|拒绝| F
  E -->|允许| H
  H --> I[事务中删除旧列表并插入新列表]
  I --> J[发布 todo.updated 事件]
  J --> K[工具结果返回模型，进入下一轮]
```

每项 Todo 有 `content`、`status`、`priority`。`Todo.update()` 接收的是**完整新列表**：先删除该会话旧记录，再插入新记录；传入空列表就会清空 Todo。事务完成后发布更新事件。[数据结构 (line 7)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/schema/src/session-todo.ts:7) · [保存逻辑 (line 29)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/todo.ts:29)

```
// 中文说明：这是调用链示意，并非可直接运行的源码。
当模型调用 todowrite(todos) 时：
    // 宿主先按当前 Agent 和会话规则检查权限。
    等待 ctx.ask("todowrite")

    // 用模型提交的整份列表替换该会话的旧 Todo。
    在数据库事务中：
        删除该会话的旧 Todo
        插入 todos 中的每一项

    // 通知订阅方，并把结果作为工具输出交回模型。
    发布 todo.updated(sessionID, todos)
    返回未完成项数量和 todos
```

关键边界是：`status = completed` 只说明**模型写入了这个状态**，不能单独证明代码已修改、测试已通过或任务已验收。[工具实现 (line 14)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/todo.ts:14)