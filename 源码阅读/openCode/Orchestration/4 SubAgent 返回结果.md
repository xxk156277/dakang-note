
**子 Agent 回传的核心内容是“最后一条消息中的最终文本”或“一段错误描述”。
父 Agent 是否继续，先由运行程序判断；允许继续时，才把结果交给主模型决定下一步。**

这里最容易混淆的是：

- **执行完成**：子 Agent 正常结束了这次运行。
- **任务完成**：用户要求的工作确实做完了。
- **工具报错**：运行过程中发生了异常。

假设主 Agent 委派：“调查为什么登录失败，并告诉我原因。”

```mermaid
flowchart TD
    %% 这里只展示默认前台 Task 的结果回传路径
    A["子 Agent 执行自己的模型与工具循环"] --> B["子循环结束，返回最后一条消息"]
    B --> C{"这条消息是否携带<br/>系统错误或失败工具？"}

    C -->|"没有"| D["取最后一个 text 片段<br/>包装成 task_result"]
    C -->|"有"| E["生成 Error<br/>子会话 ID + 错误描述"]

    D --> F["父会话保存<br/>工具 completed 状态"]
    E --> G["父会话保存<br/>工具 error 状态"]

    G --> H{"父循环是否被要求停止？"}
    H -->|"是，例如直接拒绝权限或取消"| I["停止本轮执行"]
    H -->|"否"| J["重新加载父会话历史"]
    F --> J

    J --> K["主模型读取结果或错误"]
    K --> L["决定检查、续接、重新委派或回复"]
```

注意：图中“主模型决定下一步”有一个前提——**父循环仍然允许继续，且主模型服务还能响应。**

### **“最终文本”具体是什么？**

```js
// 教学伪代码：省略 Effect、权限检查、启动和取消，只保留结果提取逻辑。
async function 执行子任务(子会话ID, 任务描述) {
  // 子 Agent 可以执行多轮模型调用和工具操作。
  const 返回消息 = await 运行子Agent循环(子会话ID, 任务描述)

  // 优先处理整条 assistant 消息携带的系统错误。
  if (返回消息.info.error) {
    const 描述 =
      返回消息.info.error.data.message ??
      返回消息.info.error.name

    throw new Error(`Subagent failed (task_id: ${子会话ID}): ${描述}`)
  }

  // 只检查本次返回消息里的失败工具，不扫描整段子会话历史。
  const 失败工具 = 返回消息.parts.findLast(
    片段 => 片段.type === "tool" && 片段.state.status === "error"
  )

  if (失败工具) {
    throw new Error(
      `Subagent failed (task_id: ${子会话ID}): ${失败工具.state.error}`
    )
  }

  // 取最后一个 text 片段；没有 text 时返回空字符串。
  const 最后文本 = 返回消息.parts.findLast(
    片段 => 片段.type === "text"
  )

  return 最后文本?.text ?? ""
}
```

对应源码：[Task 的结果提取 (line 200)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:200)。

因此，最终文本可以是一段任意自然语言，例如：

```xml
<!-- 示例：外层包装由 Task 生成，内部文字由子模型生成。 -->
<task id="ses_example" state="completed">
<task_result>
登录失败的原因是刷新 token 后，没有重新执行原来的请求。

建议修改请求拦截器中的重试分支。
我只完成了源码分析，没有修改代码，也没有运行测试。
</task_result>
</task>
```

这里有两个重要细节：

1. **没有固定报告格式。**子模型可以返回结论、文件位置、修改说明、测试结果，也可能只返回“没有找到原因”。
2. **`completed` 不证明需求已经实现。**它首先表示运行结束且通过了上述错误检查。甚至没有文本时，也可能得到内容为空的成功结果。

例如，子模型返回“缺少复现步骤，无法确认原因”，Task 仍可能标记 `completed`。父 Agent 必须理解这句话，判断任务是否真的完成。

### **发生错误时，返回内容是什么？**

默认前台 Task 失败时，通常不会正常返回 `<task_error>`，而是**抛出异常，由父会话记录为工具失败**。

源码测试中有一个明确例子：子模型请求发生网络错误，最终形成这段文案：

```
# 示例：会话 ID 为示意；错误文案格式来自源码测试。
Subagent failed (task_id: ses_example): Network connection lost
```

父会话保存的工具状态，可以简化理解为：

```
// 教学示意：省略输入参数、时间和其他 metadata。
{
  tool: "task",
  callID: "call_example",
  state: {
    status: "error",
    error: "Subagent failed (task_id: ses_example): Network connection lost"
  }
}
```

下一轮转换模型输入时，这个失败状态会被转换成**工具错误结果**。主模型主要读取其中的错误文本，而不是拿到一个 JavaScript `Error` 对象执行 `catch`。

### **错误有哪些种类，主 Agent 下一步可能是什么？**

表中“源码行为”是当前实现；“合理下一步”是工程判断，**不是 OpenCode 写死的处理策略，也不是本轮观察到的模型行为**。

| 场景                   | 返回内容或源码行为                                                              | 允许继续时，主 Agent 的合理下一步               |
| -------------------- | ---------------------------------------------------------------------- | ---------------------------------- |
| 子 Agent 没找到答案        | 可能正常返回 `completed`，文本为“未找到原因”                                          | 补充信息、缩小范围，或换调查方向                   |
| 测试命令退出码为 1           | Shell 可以正常返回测试输出和非零退出码，不一定成为工具异常                                       | 子 Agent 先分析失败；父 Agent 再检查修复和验证是否完成 |
| 子工具异常，且子任务结束时仍保留失败工具 | `Subagent failed (task_id: ...): 错误描述`                                 | 检查错误原因；修正路径、参数或任务约束后再执行            |
| 子模型请求失败              | 例如 `Subagent failed (task_id: ...): Network connection lost`           | 判断服务是否恢复，再决定是否续接；避免重复已完成的副作用       |
| 委派了不存在的 Agent        | `Unknown agent type: xxx is not a valid agent type`                    | 改用实际存在的 Agent                      |
| 超过委派深度               | `Subagent depth limit reached (1)...`                                  | 调整任务拆分，在当前层完成；源码不会自动提高配置           |
| 子 Agent 的权限请求被用户拒绝   | 可能回传 `Subagent failed (task_id: ...): The user rejected permission...` | 尊重拒绝，处理仍获授权的部分，或报告阻塞               |
| 子作业被取消               | 前台等待分支可产生 `Task cancelled`                                             | 判断取消范围；整轮被用户取消时停止执行                |

其中有两个场景值得单独展开。

**第一，测试失败不一定是 Task 失败。**
```
# 示例：测试不通过，但运行测试这个工具操作已经正常结束。
Shell 工具执行完成
  ├─ exit = 1
  └─ output = "某个断言失败……"

子模型读取测试输出
  ├─ 可以继续修改并重新测试
  └─ 也可以最后报告“测试仍失败”
```

因此，“工具执行成功”只证明命令被执行并返回了结果；它不证明测试通过。见 [Shell 返回退出码与输出 (line 585)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/shell.ts:585)。

同样，子 Agent **早先的某个工具报错，之后修正并成功结束**，不意味着整个 Task 最终必须失败。Task 的上述检查针对子循环最后返回的消息。

**第二，权限拒绝发生在哪一层，会影响父循环是否继续。**

权限中的 `deny` 表示规则直接禁止，`ask` 表示询问用户；用户随后选择 `reject`，属于拒绝这次请求。这些是不同事件。[官方权限说明](https://opencode.ai/docs/permissions/)

当前源码还有更具体的区别：

- **用户直接拒绝父 Agent 的工具请求**：父处理器识别到 `PermissionRejectedError`，默认会停止父循环。这时通常没有下一轮主模型来分析错误。
- **用户拒绝子 Agent 的工具请求**：子循环可能停止；Task 随后把它包装为普通的 `Error("Subagent failed...")`。父处理器收到的已经是普通 Task 错误，父循环可以继续。

因此，**相同的拒绝文案，不一定导致相同的循环行为**。运行程序既看文本，也在某些分支检查错误对象的类型。见 [拒绝后的停止条件 (line 200)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/processor.ts:200)。

**父 Agent 的下一步，到底由谁决定？**

可以把源码分成两个层次：

```js
// 教学伪代码：这里只保留父循环与错误有关的控制逻辑。
while (!整轮已取消) {
  // 历史中包含用户需求，以及之前保存的工具成功或失败结果。
  const 历史 = 读取父会话历史()

  // 模型根据这些信息，决定回答或继续调用工具。
  const 本轮响应 = await 调用主模型(历史)

  // 工具执行层负责把结果记录为 completed 或 error。
  const 执行状态 = await 执行工具并记录结果(本轮响应)

  // 运行程序先处理必须停止的情况。
  if (执行状态.直接拒绝且需要停止 || 执行状态.主模型错误) {
    break
  }

  // 普通工具错误可以进入下一轮历史，交给主模型判断。
  if (本轮响应.已结束且没有待处理工具) {
    break
  }
}
```

所以，这里没有统一写死的：

```
// 这是示意性的错误路由表，OpenCode 的 Task 链没有统一实现这套策略。
网络错误 => 必须重新委派
文件错误 => 必须修改路径
测试失败 => 必须再次修复
```

【源码确认】普通工具错误通常进入历史，后续决策交给模型。但模型请求本身存在一些程序级恢复逻辑：

- 可重试的网络、限流、服务错误，可以先由当前 Session 的重试策略处理。
- 上下文溢出可以触发压缩，再继续执行。
- 不能恢复的主模型错误会停止当前循环。

这意味着：**子模型的临时错误可能先在子会话内部解决，父 Agent 不一定立即看到；主模型自身失效时，也不能期待它继续思考恢复方案。**见 [重试与停止逻辑 (line 674)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/session/processor.ts:674)。

最后补上后台模式的区别：实验性后台 Task 已经提前返回 `running`，所以完成通知会作为合成消息进入父会话。失败时的内容类似：

```
<!-- 示例：后台失败通过合成消息通知父会话。 -->
<task id="ses_example" state="error">
<summary>Background task failed: inspect login</summary>
<task_error>
Subagent failed (task_id: ses_example): Network connection lost
</task_error>
</task>
```

前台失败走“工具错误”；后台完成后的失败通知走“合成消息”。两者都能给主模型提供失败信息，但保存和触发后续处理的方式不同。见 [后台结果注入 (line 227)](/Users/xuxiaokang/apps/DK-Agent/opencode/packages/opencode/src/tool/task.ts:227)。