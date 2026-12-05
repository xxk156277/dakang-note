---
tags:
  - AI
  - 面试
  - 搭建
---

### 1. 这个 AI 搭建项目的业务目标是什么？解决了什么效率问题？

这个项目的目标是让运营同学可以用自然语言完成搭建页里的高频操作，比如新增楼层、修改样式、替换图片、移动楼层、删除楼层、生成页面等。

原来这些操作需要用户在复杂编辑器里找楼层、找配置项、手动输入字段、再保存。AI 接入后，用户可以直接描述目标，AI 负责理解意图，前端负责把意图转换成安全可执行的搭建指令，从而减少人工查找、点击和重复配置的成本。

核心不是让 AI 直接生成页面数据，而是让 AI 通过前端定义好的指令调用原有搭建能力，这样既提升效率，也保证操作可控。


### 2. 前端 Agent 交互具体是什么？和普通 AI 聊天有什么区别？

#### 面试说辞版

普通 AI 聊天主要是“用户问，AI 答”。这个项目里的前端 Agent 交互是“用户说需求，AI 决定下一步操作，前端执行工具，然后把结果再反馈给 AI”。

所以前端不只是展示文字，还承担了工具执行器的角色。比如用户说“删除第 3 个楼层”，AI 会返回删除楼层的工具调用，前端校验参数后调用搭建页指令，执行完再把结果返回给模型。

#### 具体解释版

AI command 工具统一在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/AiCommand/handler.ts`

核心逻辑：

```ts

const result = await executeCommandTool(command, tool_param, {

...options,

tool,

});

```

执行后将工具结果写回上下文：

```ts

draft.context.tool_message = result.msg ?? "";
draft.context.tool_error = result.error ?? "";

```

然后通过 transport 继续发给服务端，让模型知道工具执行结果。

### 3. 用户输入一句话后，完整链路是什么？

#### 面试说辞版

用户输入文本后，AI 插件把用户输入和当前页面上下文发给 AI 服务。AI 服务返回流式内容，可能是普通文本，也可能是工具调用。前端识别到工具调用后，调用搭建端指令。搭建端执行原有业务逻辑，返回成功或失败结果。前端再把工具结果回传给模型，模型决定继续执行下一步还是给用户最终回复。

#### 具体解释版

发送消息逻辑在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/aiNative/EditrorPage/hooks/chat.ts`

关键参数：

```js
chatService.sendMessage({
	userInput: { text },

	isAgentMode: true,

	session_type: "command_mode",

	source: "babel",

	context: {
		page_id,

		activity_id,

		erp,

		category,

		floor_type,

		src_template_id,

		support_text_to_image,
	},
});
```

因为 `session_type` 是 `command_mode`，底层会走 WebSocket。

Tower 端指令通过下面文件接收并执行：

- `/Users/xuxiaokang8/babel-tower/src/client/babelCommandConnect/MessageCommand.ts`

### 4. AI 回复的流式展示怎么实现？

#### 面试说辞版

AI 回复不是等完整结果返回后一次性展示，而是服务端边生成边返回，前端边接收边更新消息列表。普通文本会追加到文本块里，工具调用会作为工具块插入消息列表。这样用户能看到 AI 正在回复、正在执行、执行结果是什么。

#### 具体解释版

核心在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/service/chat/chatV3.ts`

这里维护 `ServerMessage`，收到工具时调用：

```ts

serverMessage = onRevieveTool(serverMessage, tool);

```

同一个工具按 `tool_id` 更新：

```ts

const toolId = tool.tool_id;

const lastToolBlock = draft.content.find(

block => isToolBlock(block) && block.content.tool_id === toolId

);

```

所以同一个工具执行中可以持续更新进度或状态。

### 5. 用 SSE、WebSocket，还是 HTTP streaming？为什么？

#### 面试说辞版

项目里不是单一协议。普通对话可以走 SSE，但 AI 搭建指令模式走 WebSocket。

原因是 AI 搭建不是单向文本返回，它需要多轮工具交互：模型返回工具调用，前端执行工具，再把工具结果发回服务端。WebSocket 更适合这种双向、持续会话的场景。

#### 具体解释版

选择逻辑在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/service/chat/index.ts`
- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/service/chat/chatV3.ts`

逻辑是：

```ts

session_type === "command_mode" => WebSocket

ws === true => WebSocket

其他 => SSE V2

```

SSE V2：

- `/Users/xuxiaokang8/babel-ai-assistant/src/infra/chat/sse/sseV2.ts`

WebSocket：

- `/Users/xuxiaokang8/babel-ai-assistant/src/infra/chat/webSocket/index.ts`

### 6. 消息类型怎么设计？

#### 面试说辞版

消息整体分用户消息和服务端消息。服务端消息内部再拆成不同块，比如文本块、工具块。文本块负责展示 AI 回复，工具块负责展示正在执行什么操作、执行结果是什么。

这样设计的好处是：一条 AI 回复里可以同时包含文字、工具调用、工具进度和工具结果，而不是把所有内容混在一个字符串里。

#### 具体解释版

模型定义在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/models/Message.ts`
- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/models/MessageBlock.ts`
- `/Users/xuxiaokang8/babel-ai-assistant/src/domain/models/Tool.ts`

实际链路里核心是：

```ts

type: "text"

type: "tool"

```

工具块内容包括：

```ts

tool_id

tool_name

tool_param

tool_result

tool_progress

status

```

### 7. 模型返回工具调用时，前端怎么识别和解析？

#### 面试说辞版

前端不会把所有 AI 回复都当文本处理。底层收到工具事件后，会根据 `tool_name` 找对应的工具处理器。如果是已注册的 AI command，就走统一 command handler；如果是生成页面、换样式这类特殊工具，就走各自的 handler。

#### 具体解释版

工具处理器入口：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/index.ts`

```ts

export const getToolHandler = (toolName: string): ToolHandler | null => {

if (isCommandTool(toolName)) {

return toolHandlers.command;

}

if (toolName in toolHandlers) {

return toolHandlers[toolName as keyof typeof toolHandlers];

}

return null;

};

```

工具集合：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/handlers.ts`

包括：

```ts

generate_page

command

change_floor_style

generate_guide

generate_native_page

```

### 8. 工具调用 JSON 结构大概是什么样？参数怎么设计？

#### 面试说辞版

工具调用一般包含工具名、工具 ID、参数、执行结果和状态。比如删除楼层，模型会返回 `DeleteFloor`，参数是要删除的楼层序号数组。前端会先校验参数结构，再真正调用搭建端指令。

#### 具体解释版

以删除楼层为例：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/AiCommand/deleteFloor/index.tsx`

给模型的格式类似：

```xml

<tool_name>DeleteFloor</tool_name>

<arguments>

<![CDATA[

{

"deleteOrder": [3, 5]

}

]]>

</arguments>

```

参数 schema：

```ts

const inputSchema = {

deleteOrder: z.array(z.number()),

};

```

执行时：

```ts

executeBabelCommand("deleteFloor", {

deleteOrder,

});

```

### 9. 工具执行成功或失败后，怎么把结果返回给模型？

#### 面试说辞版

工具执行完成后，前端会把执行结果写入下一次请求上下文。成功时告诉模型“执行成功，改了什么”；失败时告诉模型“失败原因是什么”。模型收到后可以继续执行下一步，也可以把错误转成用户可理解的回复。

#### 具体解释版

在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/AiCommand/handler.ts`

成功或失败会写入：

```ts

draft.context.tool_message = result.msg ?? "";

draft.context.tool_error = result.error ?? "";

```

然后：

```ts

transport.send(nextParams);

```

也就是把工具结果重新发给服务端。

### 10. 半截 JSON、非法 JSON、不存在工具名怎么兜底？

#### 面试说辞版

项目里对工具参数有校验。比如 AI command 会用 schema 校验参数，如果参数不符合预期，会标记为解析失败，并把错误信息返回给模型。

但从当前代码看，没有看到一套针对所有“半截 JSON”的通用恢复机制。更准确地说，只有当底层已经解析成工具对象后，前端才会进入工具执行逻辑；进入执行逻辑后，会做参数校验。

#### 具体解释版

参数校验在：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/AiCommand/handler.ts`

```ts

const { success, data, error } =

command.inputSchema?.safeParse(tool_param) ?? {};

```

失败时：

```ts

status: "parse_error"

```

并返回：

```ts

msg: `【工具执行信息】指令执行失败, 参数错误: ${error?.message}`

```

不存在工具名方面，`getToolHandler` 找不到 handler 就不会执行对应工具。当前代码里没有看到统一“未知工具告警 UI”，主要是不会进入有效工具执行链路。

### 11. 为什么要抽象成固定的 12 条 / 多条指令？

#### 面试说辞版

因为不能让 AI 直接操作复杂编辑器状态。编辑器内部状态很复杂，如果让模型直接生成页面数据，风险会很高。所以我们把 AI 能做的事收敛成一组稳定指令，比如读取页面、选择楼层、编辑楼层、移动楼层、删除楼层、生成页面等。

这些指令是 AI 的能力边界，模型只能在这个边界内编排动作。

#### 具体解释版

Tower 指令注册在：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/index.ts`

指令由下面文件统一管理：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/CommandManager.ts`

比如删除楼层：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/deleteFloor/index.ts`

```ts

CommandManager.registerCommand({

name: 'deleteFloor',

scenes: ['aiScene/aiNative'],

execute

})

```

简历里写 12 条，是你参与专项最终沉淀的 AI 场景核心指令。代码仓库里实际注册的 command 更多，其中有些不是纯 AI 搭建核心场景。

### 12. 指令和原有搭建页逻辑是什么关系？

#### 面试说辞版

指令不是重写一套搭建逻辑，而是包装原有能力。比如新增楼层还是走原来的新增楼层 action；修改字段还是走属性面板原来的修改逻辑；删除楼层还是走原来的删除 saga。

这样做的好处是不用绕过原有校验、联动和状态更新，AI 只是多了一个调用入口。

#### 具体解释版

新增楼层：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/addFloor/execute.ts`

```ts

tools.dispatch({

type: LEFT_PANEL_ACTION_TYPES.ADD_FLOOR,

payload

})

```

删除楼层：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/deleteFloor/execute.ts`

```ts

tools.dispatch({

type: EDITOR_ACTION_TYPES.EDITOR_DELETE_FLOOR,

payload

})

```

编辑当前楼层：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/editCurrentFloor/execute.ts`

```ts

const onChange = fieldsRegistry[propName]?.onChange;

const result = onChange(val);

```

### 13. `readPageInfo` 是怎么生成的？给模型的页面上下文包含什么？

#### 面试说辞版

`readPageInfo` 会把当前搭建页状态压缩成一段结构化文本，给模型做决策。它不会把完整页面 JSON 给模型，而是给页面名、活动名、当前楼层、所有楼层列表、子楼层结构、当前楼层商品信息、当前楼层可编辑字段等。

模型根据这些信息知道“现在有哪些楼层、当前选中谁、可以改哪些字段”。

#### 具体解释版

Tower 生成逻辑：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/readPageInfo/execute.ts`

最终返回：

```ts

{

code: 200,

subCode: 0,

data: pageInfoPrompt

}

```

内容类似：

```md
## 页面信息

页面名称：xxx

活动名称：xxx

当前选中的楼层：楼层 1 页面标题(...)

所有楼层信息：

- 楼层 1: 页面标题(...)

- 楼层 2: 图片热区(...)

## 当前楼层商品

商品类目：数码

商品组规则：无

## 当前楼层可编辑的属性

### 属性名：标题样式-标题背景颜色

key：configData.xxx

类型：字符串（颜色）

当前值：#ffffff
```

WebSocket 上下文里会调用：

- `/Users/xuxiaokang8/babel-ai-assistant/src/infra/chat/webSocket/index.ts`

```ts

executeBabelCommand("readPageInfo")

```

把 `page_info` 合到上下文。

### 14. 上下文怎么做剪裁和脱敏？哪些信息不能给模型？

#### 面试说辞版

上下文不是完整业务现场，而是最小可决策摘要。比如楼层只给名称、顺序、key、当前楼层可编辑字段；不会把完整 Redux、完整页面 JSON、权限票据、实验配置、接口 header、用户隐私这些给模型。

当前代码里主要体现为 `readPageInfo` 的摘要化设计。它从页面状态和字段注册表里提取模型需要的信息，而不是直接把内部状态全部传出去。

#### 具体解释版

`readPageInfo` 只拼文本摘要：

- 页面名称
- 活动名称
- 当前选中楼层
- 所有楼层列表
- 子楼层
- 当前楼层商品类目 / 商品组规则
- 当前楼层可编辑字段

敏感信息方面，当前代码里没有看到完整的“统一脱敏中间件”。准确表述应该是：

> 当前主要通过上下文生成阶段做白名单式裁剪，没有把完整状态透传给模型；但如果要进一步完善，可以增加统一脱敏层，对 token、cookie、权限细节、实验配置做删除或摘要化。

### 15. `RegisterField` 做了什么？为什么 AI 修改字段要走它？

#### 面试说辞版

`RegisterField` 是属性面板字段和 AI 指令之间的桥。属性面板里的字段渲染时，会把字段 key、标题、当前值、字段说明和真实修改函数注册起来。

AI 要改字段时，不直接改数据，而是根据字段 key 找到对应的修改函数执行。这样可以复用原来属性面板的校验、联动和副作用。

#### 具体解释版

实现位置：

- `/Users/xuxiaokang8/babel-tower/src/client/babelCommandConnect/rigistry/fieldRegistry.tsx`

```ts

export const fieldsRegistry = {} as Record<string, RegisterFieldProps>

```

注册逻辑：

```ts

fieldsRegistry[name] = field

```

卸载时删除：

```ts

delete fieldsRegistry[name]

```

`readPageInfo` 用它生成字段上下文，`editCurrentFloor` 用它执行修改：

```ts

const onChange = fieldsRegistry[propName]?.onChange;

const result = onChange(val);

```

### 16. 如果模型返回不存在的楼层 ID、字段 key 或越权操作，前端怎么处理？

#### 面试说辞版

模型返回的只是意图，不是最终操作结果。前端和搭建端会做二次校验。比如字段 key 必须能在注册表里找到，楼层必须存在，当前模板必须支持 AI 编辑，页面状态也必须允许编辑。校验不过就返回失败，不会强行修改页面。

#### 具体解释版

字段不存在：

- `/Users/xuxiaokang8/babel-tower/src/client/babelBizCommands/commands/editCurrentFloor/execute.ts`

```ts

const onChange = fieldsRegistry[propName]?.onChange;

```

找不到时返回：

```ts

{

code: 200,

subCode: 400,

message: '属性不存在，修改失败'

}

```

模板不支持编辑：

```ts

if (!allowedTemplates?.includes(instanceType)) {

return {

code: 200,

subCode: 400,

message: '该楼层模板不支持编辑'

}

}

```

删除楼层时也会校验楼层是否存在、是否可删。

### 17. 删除楼层、移动楼层、批量修改这类高风险操作怎么校验或兜底？

#### 面试说辞版

当前代码里没有统一的“AI 自动指令二次确认”机制。删除、移动、编辑收到工具调用后会直接执行，但执行前后都有参数校验和业务校验。

删除楼层尤其做了比较多限制，比如页面标题不能删、页面设置不能删、锁定楼层不能删、楼层不存在不能删、部分业务模板不能删。

#### 具体解释版

删除工具参数校验：

- `/Users/xuxiaokang8/babel-ai-assistant/src/features/AiCommand/deleteFloor/index.tsx`

```ts

deleteOrder: z.array(z.number())

```

Tower 删除校验：

- `/Users/xuxiaokang8/babel-tower/src/client/babelSagas/editor/deleteFloor/index.ts`

不可删除情况包括：

- 楼层不存在
- 楼层组
- RN 模块
- 页面标题
- 页面设置
- 锁定素材
- 新人权益模板限制
- 权限不足

顶部楼层不能删：

```ts

if (TOP_FLOOR_TYPES.includes(floorType)) {

disableDeleteFloorOrderList.push(order)

return false

}

```

需要注意：没有看到 AI 删除楼层前弹确认框。

### 18. AI 连续执行多条指令时，状态管理怎么和原有 Redux / 编辑器状态打通？

#### 面试说辞版

AI 连续执行多条指令时，每条指令都会通过 Tower 的 command 系统派发原有 action 或调用原有字段修改函数。页面状态仍然由原编辑器的 Redux 和 saga 管理，AI 不维护另一套页面状态。

这样可以保证 AI 操作和人工操作最终进入同一套状态更新链路。

#### 具体解释版

`MessageCommand` 会把 dispatch 包装成异步：

- `/Users/xuxiaokang8/babel-tower/src/client/babelCommandConnect/MessageCommand.ts`

```ts

this.reduxTools.dispatch = this.createAsyncDispatch()

```

指令执行时拿到：

```ts

tools.dispatch

tools.store

tools.send

```

新增、删除、批量编辑都会走原 action：

```ts

ADD_FLOOR

EDITOR_DELETE_FLOOR

EDITOR_CURRENT_FLOOR_BATCH

EDITOR.UPDATE__VIEW_INSTANCE_RAWDATA

```

### 19. AI 操作页面时，撤销重做历史怎么处理？

#### 面试说辞版

基于当前代码，没有看到 AI 指令和原有撤销重做历史做统一打通，也没有看到“把一次 AI 任务里的多条指令合成一个可撤销任务”的实现。

当前更像是每条 AI 指令复用原有编辑器操作。单条批量编辑可以合并多个字段更新，但跨多条 AI 指令没有 AI 事务。

#### 具体解释版

没有看到类似：

```ts

beginAITransaction

commitAITransaction

rollbackAITransaction

```

`editCurrentFloorBatch` 只能在单条指令内合并字段：

- `/Users/xuxiaokang8/babel-tower/src/client/babelSagas/editor/editCurrentFloorBatch.tsx`

```ts

yield put({

type: EDITOR.UPDATE__VIEW_INSTANCE_RAWDATA,

payload: { updateQueue: newUpdateQueue }

})

```

准确回答：

> 当前不支持跨多条 AI 指令合成一个撤销历史。后续如果要做，可以在 AI 任务开始前记录页面快照，执行中记录 diff，任务结束后生成一个 AI transaction。

### 20. AI Coding 实践里，如何用 AI 分析 PRD、拆任务、生成代码并避免错误代码？

#### 面试说辞版

这部分更多是我的工程实践，不是项目代码里的固定功能。我会先让 AI 把 PRD 转成结构化 Markdown，包括业务目标、功能范围、页面状态、接口依赖、边界场景和验收标准。然后再拆成前端任务，比如消息展示、工具解析、指令接入、错误兜底、埋点等。

避免错误代码主要靠项目约束文档和人工 review。比如要求 AI 先读现有代码模式，复用已有组件和 service，不随意新增抽象；生成代码后我会检查类型、状态更新、异常分支和真实业务链路。

#### 具体解释版

可以沉淀的 Markdown 结构：

```md
# 业务目标

# 用户流程

# 前端改动范围

# 消息类型

# 工具调用协议

# 指令清单

# 状态管理

# 异常兜底

# 验收标准

# 风险点
```

结合这个项目，AI Coding 不能让 AI 随意写：

- 直接改页面 JSON
- 绕过 `RegisterField`
- 绕过 `commandCalling`
- 绕过原有 Redux / saga
- 绕过字段校验

而是要求它遵守：

- 工具调用走 `ai-assistant handler`
- 搭建操作走 `babelBizCommands`
- 字段修改走 `RegisterField onChange`
- 页面上下文走 `readPageInfo`

这也是“沉淀项目约束文档”的价值：让 AI 生成代码时不会偏离项目架构。
