# Tool Use for Language Model Agents｜语言模型智能体的工具使用

原课件：[[lecture-02-tool-use.pdf]]。本讲义对应 PDF 物理页码 1–60。英文按课件可辨认文字转录，中文紧随对应内容；图表和截图仅记录可确认的信息。课件引用与示例代码按原页保留，不表示已单独核验链接内容或代码可运行性。

### Tool Use for Language Model Agents｜语言模型智能体的工具使用

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-01.png]]

**Tool Use for Language Model Agents**  
语言模型智能体的工具使用。

**How models turn token predictions into actions.**  
模型如何把 token 预测转化为行动。

**Carnegie Mellon University · Language Technologies Institute · Graham Neubig.**  
卡内基梅隆大学 · 语言技术研究所 · Graham Neubig。

本页总结：封面给出本讲主题：语言模型如何借助工具从生成 token 走向执行动作。

## Basic idea｜基本思路
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-02.png]]
### Tool definition｜工具定义
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-03.png]]

**A tool is an interface through which a language model can invoke an external computer program.**  
工具是一种接口，语言模型通过它调用外部计算机程序。

**Search · Calculator · Browser · Python · API.**  
搜索 · 计算器 · 浏览器 · Python · API。

**The model proposes; external software decides whether and how to execute.**  
模型提出调用请求；外部软件决定是否执行以及如何执行。

课件引用：[What Are Tools Anyway? · Wang et al., COLM 2024](https://arxiv.org/abs/2403.15452)。

本页总结：工具是模型与外部程序之间的接口，调用请求和实际执行由不同部分负责。

### Benefits of tools｜工具的益处

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-04.png]]

**Extend — Access information or actions unavailable in the model's parameters.**  
扩展能力：获取模型参数中没有的信息，或执行参数本身无法完成的动作。图中以 `get_time()` 获取现实时间（示意为下午 3 点）为例。

**Facilitate — Delegate operations external programs perform more reliably or efficiently.**  
辅助执行：将外部程序做得更可靠或更高效的操作交给它们。图中以计算器处理算式 `(35.223 × 1.6)² / 7` 为例，图中显示结果 `453.7`；中间步骤文字较小，讲义不据此推定完整计算过程。

课件引用：[What Are Tools Anyway? · Wang et al., COLM 2024](https://arxiv.org/abs/2403.15452)。

本页总结：工具一方面连接模型无法直接获得的外部信息与行动，另一方面承担计算等更适合由程序执行的操作。

### Tool-use scenarios｜工具使用场景

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-05.png]]

| Need | Example tool | Benefit |
| --- | --- | --- |
| Current information｜当前信息 | Search｜搜索 | Fresh evidence｜新近证据 |
| Exact computation｜精确计算 | Calculator or Python｜计算器或 Python | Reliable execution｜可靠执行 |
| Private state｜私有状态 | Account API｜账户 API | Authorized application data｜经授权的应用数据 |
| External action｜外部动作 | Browser or API｜浏览器或 API | Changes the environment｜改变外部环境 |

**Call tools only when their benefit outweighs latency, cost, failure, and risk.**  
只有当工具的收益超过延迟、成本、失败可能性和风险时，才调用工具。

本页总结：是否用工具取决于任务需求，也要把调用代价和风险计入选择。

## Examples of tools｜工具示例

### Building ChatGPT｜构建 ChatGPT
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-07.png]]

**What sorts of things can you help me do?**  
你能帮我做哪些事情？

**I can answer questions, find information, run code, create images, and complete specific workflows.**  
我可以回答问题、查找信息、运行代码、生成图像，以及完成特定工作流。

**What calls are necessary? Start from the abilities we want, then define a narrow interface for each kind of interaction.**  
需要哪些调用？先从期望的能力出发，再为每类交互定义范围明确的接口。

本页总结：工具设计从产品需要的能力出发，为每类能力提供窄接口。

### Textual responses｜文本回答

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-08.png]]

**`finish(text)` — Return the final text and stop the agent loop. This is a harness control action, not an external program.**  
`finish(text)`：返回最终文本并停止 Agent 循环。这是运行框架的控制动作，而不是外部程序。

**What is the capital of Ghana? → `finish("Accra is the capital of Ghana.")` → Accra is the capital of Ghana.**  
“加纳的首都是什么？”→ 调用 `finish` 返回“阿克拉是加纳的首都。”→ 最终显示该回答。

本页总结：最终回答也可以表示成一次受控调用，但它不属于外部工具执行。

### Information retrieval｜信息检索
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-09.png]]

**`search_web(query)` — Retrieve information from the web.**  
`search_web(query)`：从网络检索信息。

**What did CMU announce today? → Tool call: `search_web("site:cmu.edu announced today")` → Tool result: Three matching news items... → CMU announced three items today...**  
“CMU 今天宣布了什么？”→ 工具调用：在 `cmu.edu` 站点搜索当天公告 → 工具结果：三个匹配的新闻条目…… → 模型据此作答：“CMU 今天公布了三项内容……”这里是课件的示意结果，并非本讲义对当天新闻的核查。

本页总结：检索工具把外部信息返回给 Agent，再由 Agent 组织最终回答。

### Code execution｜代码执行

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-10.png]]

**`execute_code(code)` — Run a program in an isolated environment and return its output.**  
`execute_code(code)`：在隔离环境中运行程序并返回输出。

**What is the mean of 18, 23, 41, and 54? → Tool call: `execute_code("sum([18,23,41,54])/4")` → Tool result: `34.0` → The mean is 34.**  
“18、23、41、54 的平均值是多少？”→ 调用代码执行工具计算 → 工具返回 `34.0` → 回答平均值为 34。代码保持课件原样；其作用是求和后除以 4。

本页总结：代码执行工具负责计算并返回输出，Agent 再把结果转为用户可读的回答。

### Image generation｜图像生成

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-11.png]]

**`generate_image(query)` — Generate an image from a textual description.**  
`generate_image(query)`：根据文字描述生成图像。

**Create a watercolor robot studying in a library. → Tool call: `generate_image("watercolor robot studying in a library")` → Tool result: `generated_image.png` → Here is the generated image.**  
“生成一幅在图书馆学习的水彩机器人图像。”→ 调用图像生成工具 → 返回图像文件 `generated_image.png` → 向用户展示生成图像。

本页总结：图像生成示例展示了非文本结果如何作为工具结果交回 Agent。

### Custom functions｜自定义函数

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-12.png]]

**`create_grocery_cart(items)` — Expose an application-specific capability through one typed call.**  
`create_grocery_cart(items)`：通过一次带类型约束的调用，开放应用特有的能力。

**Make a cart with bananas, milk, and coffee. → Tool call: `create_grocery_cart(["bananas","milk","coffee"])` → Tool result: Cart C17 · 3 items · $31.42 → I created a three-item cart totaling $31.42.**  
“把香蕉、牛奶和咖啡放进购物车。”→ 调用建购物车函数 → 返回购物车 C17、3 件商品、总价 31.42 美元 → Agent 告知用户已创建购物车。商品和金额是课件示例。

本页总结：自定义函数把应用动作封装成一个可供 Agent 调用的类型化接口。

## Programmatic tool calling｜程序式工具调用
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-13.png]]

本页是章节分隔页，除标题外没有正文。

本页总结：接下来讨论把代码本身作为组合工具的方式。

### Code as a meta-tool｜代码作为元工具

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-14.png]]

**Built-in functions → tools · External libraries → tools · Utility functions → tools.**  
内置函数 → 工具；外部库 → 工具；实用函数 → 工具。

**Q: The bakers baked 200 loaves of bread ... How many loaves of bread did they have left?**  
问题：面包师烤了 200 条面包……最后还剩多少条？图中代码用变量、赋值和减法组合求解；题干有省略号，因此不能从可见文字重建完整题目。

**LM: The bakers started with 200 loaves. They sold 93 in the morning ... The answer is 62.**  
左侧语言模型的文字回答：面包师起初有 200 条面包，上午卖出 93 条……答案是 62。图中省略了中间叙述。

**Q: The table shows how many... What is the max number of vacation days across years? Year 2013, 2014, 2015; vacation days 23, 18, 11.**  
问题：表格列出各年的休假天数，最大值是多少？2013、2014、2015 年分别为 23、18、11 天。图中代码借助 pandas 的 `max()` 求最大值。

**Q: Who is wearing the dress?**  
问题：谁穿着连衣裙？图中代码依次调用 `locate_objects`、`crop_region` 和 `visual_qa`，展示多个实用函数的组合。

**Code composes control flow, libraries, and multiple operations in one action.**  
代码能在一次动作中组合控制流、库和多个操作。

课件引用：[What Are Tools Anyway? · Wang et al., COLM 2024](https://arxiv.org/abs/2403.15452)。

本页总结：代码可以把算术、外部库和多步工具操作编排成一次程序式调用；图中的三个例子分别对应这三类组合。

### Programmatic composition｜程序式组合

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-15.png]]

**Instruction: Determine the most cost-effective country to purchase the smartphone model “CodeAct 1”. The countries to consider are the USA, Japan, Germany, and India.**  
任务：确定在哪个国家购买“CodeAct 1”手机最划算；候选国家是美国、日本、德国和印度。

**Available APIs: `lookup_rates`, `convert_and_tax`, `estimate_final_price`, `lookup_phone_price`, `estimate_shipping_cost`.**  
可用 API：查询汇率、换算并计税、估算最终价格、查询手机价格和估算运费。

**LLM Agent using [Text/JSON] as Action · CodeAct: LLM Agent using [Code] as Action.**  
左侧 Agent 以文本或 JSON 表达每次动作；右侧 CodeAct Agent 用代码表达动作。

**Fewer Actions Required! · Control & Data Flow of Code Simplifies Complex Operations · Re-use `min` Function from Existing Software Infrastructures (Python library).**  
所需动作更少；代码的控制流和数据流简化复杂操作；还可复用 Python 库现有的 `min` 函数。

**Response: The most cost-effective country to purchase the smartphone model is Japan with price 904.00 in USD.**  
两侧示例给出的最终回答都是：在日本购买该手机最划算，价格为 904.00 美元。课件截图省略了部分交互，不能仅据静态图重建完整执行轨迹。

课件引用：[CodeAct · Wang et al., ICML 2024](https://arxiv.org/abs/2402.01030)。

本页总结：课件用购机比较示例说明，程序式组合可把多次查询和计算纳入一段控制流，并减少显示出来的交互次数。

### CodeAct results｜CodeAct 结果

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-16.png]]

**Success Rate (%) · Average Number of Interaction Turns.**  
图表比较成功率（%）与平均交互轮数。

**Action Mode: Code as Action · JSON as Action · Text as Action.**  
动作表示方式：代码、JSON、文本。

**In the displayed subset, code had the best success rate for 8/8 models.**  
在图中展示的 8 个模型子集中，代码动作的成功率在 8/8 个模型上最高。

**Code used the fewest turns for 7/8; across all 17 models, both counts are 12/17.**  
代码动作在所展示的 8 个模型中有 7/8 个交互轮数最少；在全部 17 个模型中，上述两项计数均为 12/17。这里转述的是课件中的实验结果，不外推到所有模型或任务。

课件引用：[CodeAct · Wang et al., ICML 2024](https://arxiv.org/abs/2402.01030)。

本页总结：课件用成功率和交互轮数比较代码、JSON 与文本动作表示，并给出展示子集及全部模型的计数。

### Code is a high-power tool｜代码是高能力工具

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-17.png]]

**Expressive — Loops · variables · libraries. Good for multi-step data manipulation and composition.**  
表达力强：循环、变量、库适合多步数据处理与组合。

**Harder to constrain — Broad action space. Validation is less precise than for a narrow typed function.**  
更难约束：动作空间宽泛；相比范围明确的类型化函数，更难精确验证。

**Higher impact — Files · network · processes. Use sandboxing, resource limits, permissions, and audit logs.**  
影响更大：代码可接触文件、网络与进程；应使用沙箱、资源限制、权限和审计日志。

本页总结：代码的组合能力带来更大的动作空间和副作用，因此需要与之相称的执行边界。

## Mechanics of providing tools｜提供工具的机制
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-18.png]]

本页是章节分隔页，除标题外没有正文。

本页总结：接下来追踪工具定义、调用、派发和结果回传的过程。

### Tool calls as tokens｜作为 token 的工具调用

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-19.png]]

**Text continuation: `The weather is sunny.`**  
普通文本续写：“天气晴朗。”

**Tool continuation: `<tool_call> get_weather(...)`.**  
工具调用续写：以 `<tool_call>` 标记并请求 `get_weather(...)`。

**The model requests an action. The harness executes it.**  
模型请求动作；运行框架执行动作。

本页总结：工具调用在模型侧仍以输出 token 的方式产生，实际执行发生在模型外部的运行框架中。

### Quick review: messages become model input｜回顾：消息如何成为模型输入

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-20.png]]

**API messages: system — “Be concise.”; user — “Weather in Pittsburgh?”; assistant — “I need current data.”**  
API 消息：系统消息“简洁回答”；用户消息“匹兹堡天气如何？”；助手消息“我需要当前数据”。

**Qwen input sequence: `<|im_start|>system ... <|im_end|>`, `<|im_start|>user ... <|im_end|>`, `<|im_start|>assistant ... <|im_end|>`.**  
Qwen 输入序列：聊天模板把每条带角色的 API 消息序列化成具有起止标记的一段模型输入。

**Roles structure the API; the template serializes one model-input sequence.**  
角色组织 API 消息；模板将其序列化为一段模型输入序列。

本页总结：API 的多条角色消息通过聊天模板变成模型读取的单个序列。

### Tools add structure to the request｜工具为请求增加结构

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-21.png]]

**Tool definition:** `type: function`; function name `get_weather`; object parameter `city` of type `string`; `city` is required.  
工具定义：类型为函数，函数名是 `get_weather`；参数是对象，其中 `city` 为必填字符串。

**API request:** `client.chat.completions.create(model=model, messages=messages, tools=[weather_tool])`.  
API 请求：向模型传入模型名、消息和天气工具定义。此处代码是课件示例，具体 API 以所用客户端为准。

**The harness sends messages and tool schemas; the template exposes both to the model.**  
运行框架发送消息与工具模式；模板把两者呈现给模型。

本页总结：模型能看到工具的名称与参数结构，前提是运行框架把工具模式纳入请求。

### Definition in, tool call out｜输入定义，输出调用

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-22.png]]

**Prompt contains:** `<tools>{"name":"get_weather", ...}</tools>`.  
提示中包含 `get_weather` 的工具定义。

**Model emits:** `<tool_call>{"name":"get_weather","arguments":{"city":"Pittsburgh"}}</tool_call>`.  
模型输出工具调用，其中 `city` 参数为 `Pittsburgh`。

**The model emits the call content; the API response attaches a unique call ID.**  
模型输出调用内容；API 响应为调用附上唯一 ID。

本页总结：工具定义经提示进入模型，模型生成调用内容，调用 ID 由外层响应关联。

### Same tool call, different model protocols｜同一次工具调用，不同模型协议
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-23.png]]

**Qwen 3.8 — Function + parameter tags:** `<tool_call>`, `<function=get_weather>`, `<parameter=city>Pittsburgh</parameter>`.  
Qwen 3.8：用函数和参数标签表示工具名与参数值。

**Mistral Small 4 — Control token + call ID:** `[TOOL_CALLS] [{"name":"get_weather","arguments":{"city":"Pittsburgh"},"id":"abc123xyz"}]</s>`.  
Mistral Small 4：通过控制 token 和调用 ID 表示同一次调用。

**DeepSeek V3.2 — DSML invocation block:** `function_calls` → `invoke name="get_weather"` → `parameter name="city" string="true">Pittsburgh`.  
DeepSeek V3.2：使用 DSML 调用块表达函数名与参数。原图中的 DSML 标记样式见上方原图。

**One schema; model-specific serialization and parsing.**  
同一份工具模式，需要按不同模型协议进行序列化和解析。

本页总结：逻辑上的工具调用可以相同，但模型输入输出协议存在差异，运行框架需适配。

### How OpenHands dispatches a tool call｜OpenHands 如何派发工具调用

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-24.png]]

**1 · Register at initialization: Tool spec (`BashTool`) → Resolve + configure (`resolve_tool(spec, state)`) → Name → definition (`tools_map[name]`; schema · Action · executor).**  
第一步，初始化注册：工具规格 `BashTool` 经解析和配置，形成按名称索引的定义，包含模式、动作类型和执行器。

**2 · Dispatch each model call: Parse `{name, args}` → Lookup `tools_map[name]` → Validate `action_from_arguments(args)` → Execute `executor(action)` → Return `ObservationEvent(call_id)`.**  
第二步，派发每次模型调用：解析名称和参数 → 查找工具 → 把参数验证并构造成动作 → 调用执行器 → 返回带调用 ID 的观察事件。

本页总结：这张图把工具注册与运行时派发分开；模型输出需经过查找、验证和执行后才成为观察结果。

### Results return by call ID｜结果按调用 ID 返回

![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-25.png]]

**Assistant tool call:** `id: call_123`, `name: get_weather`, `arguments: {"city":"Pittsburgh"}`.  
助手发出的工具调用：ID 为 `call_123`，工具名为 `get_weather`，参数是城市匹兹堡。

**Tool-result message:** `role: tool`, `tool_call_id: call_123`, `content: "72°F · sunny"`.  
工具结果消息：角色为工具，通过 `tool_call_id` 对应调用，并返回“72°F · 晴朗”。

**`tool_call_id` matches results to calls, including parallel calls.**  
`tool_call_id` 将结果与调用配对，并发调用时尤其重要。

本页总结：唯一调用 ID 是把工具结果准确放回原调用位置的关联键。

## Constrained decoding｜约束解码

### Malformed tool calls｜格式错误的工具调用
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-27.png]]
```js
Model output:
{
	"name":"get_weather", 
	"arguments":{
		"city":"Pittsburgh"
	}
// }
```

模型输出的调用缺少右花括号 `}`；
运行框架无法解析。这里是刻意展示的错误格式。

> 本页总结：即使工具名和参数含义看似明确，语法不完整也会使调用无法进入执行阶段。
### Tool-call constraints｜工具调用约束
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-28.png]]

**Syntax — valid JSON.**  
语法：合法 JSON。
**Shape — expected fields.**  
结构：包含预期字段。
**Types — city is a string.**  
类型：`city` 是字符串。
**Values — units is C or F.**  
取值：`units` 只能是 `C` 或 `F`。

**Constraints ensure form—not truth, permissions, tool choice, or task success.**  
这些约束保证输出形式，并不保证事实正确、权限合规、工具选得对或任务完成。

> 本页总结：格式约束只覆盖调用的语法和数据形状，不能替代语义和权限判断。

### JSON Schema｜JSON Schema
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-29.png]]

**Vocabulary for describing JSON data.**  
用于描述 JSON 数据的词汇体系。
**Types, required fields, allowed values.**  
可描述类型、必填字段和允许的取值。
**Machine-readable validation rules.**  
机器可读取的验证规则。

课件示例模式保持原样：

```json
{
  "type": "object",
  "properties": {
    "city": {"type": "string"},
    "units": {"enum": ["C", "F"]}
  },
  "required": ["city"],
  "additionalProperties": false
}
```

代码说明：这个模式要求对象包含字符串 `city`，`units` 如出现则只能取 `C` 或 `F`，且不允许额外字段。

课件引用：[JSON Schema Core · Draft 2020-12](https://json-schema.org/draft/2020-12/json-schema-core.html)。

> 本页总结：JSON Schema 用机器可读规则描述工具参数的结构与允许值。

### Schema-valid vs. schema-invalid｜符合与不符合模式的示例
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-30.png]]
**Schema-valid: `{"city":"Pgh","units":"F"}`.**  
符合模式：`city` 是字符串，`units` 为允许值 `F`。
**Schema-invalid: `{"city":"Pgh","units":"K"}`.**  
不符合模式：虽然仍是合法 JSON，但 `K` 不属于允许的 `units` 取值。

**Both are JSON; only “F” derives from `unit → "C" | "F"`.**  
两者都是 JSON；在图中的单位语法 `unit → "C" | "F"` 下，仅 `F` 是有效推导结果。

> 本页总结：JSON 语法正确与满足特定工具模式是两层不同的检查。

### A pushdown automaton adds a stack｜下推自动机增加栈
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-31.png]]

**Finite control: expect value → inside value → expect separator**.   
有限控制：从期待值，到值内部，再到期待分隔符；
**State records the local position in a grammar rule**.
状态记录当前处于语法规则的哪个局部位置。

**Stack memory: `{` push object; `[` push array; `]` pop array; `}` pop object. The stack remembers arbitrarily deep nesting.**  
栈记忆：遇到 `{` 压入对象，遇到 `[` 压入数组；遇到对应右括号时出栈。栈记住任意深度的嵌套结构。

**State tracks the current rule; the stack remembers where nested rules return.**  
状态追踪当前规则；栈记住嵌套规则完成后返回哪里。

本页总结：下推自动机通过有限状态与栈配合，处理 JSON 等具有嵌套结构的语法。

### Grammar checking happens below tokenization｜语法检查发生在分词边界之下
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-32.png]]

**Compile once: `unit → "C" | "F"` → byte-level PDA.**  
先编译一次：把单位语法转换为字节级下推自动机。

**Check every candidate token: Token `t₁: "F"}` → decoded bytes `22 46 22 7D` → run all bytes through `advance(bytes)` → keep or mask.**  
检查每个候选 token：示例 token `"F"}` 解码后包含多个字节；逐字节推进自动机，再决定保留还是屏蔽该 token。

**A token may cross several grammar terminals—or end partway through one—so token boundaries cannot be treated as grammar boundaries.**  
一个 token 可能跨越多个语法终结符，也可能在某个终结符中间结束，因此不能把 token 边界当成语法边界。

课件引用：[XGrammar · Dong et al., MLSys 2025](https://arxiv.org/abs/2411.15100)。

本页总结：结构化解码要在候选 token 的字节级内容上检查语法，而不能只按 token 数量推进。

### Example: cached token-mask generation｜示例：缓存式 token 掩码生成
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-33.png]]
**1 · Parse the prefix — Advance persistent PDA stacks over the bytes already emitted.**  
第一步，解析已输出前缀：用已生成的字节推进持久化 PDA 栈。

**2 · Fetch cached decisions — The stack-top node indexes precomputed validity for context-independent tokens.**  
第二步，读取缓存判断：用栈顶节点查找与上下文无关的 token 预计算有效性。

**3 · Check the minority — Run context-dependent candidate tokens against the full stack; union results across matching stacks.**  
第三步，检查少数依赖上下文的候选 token：对完整栈运行检查，并合并匹配栈上的结果。

**4 · Mask and continue — Combine the decisions, mask the logits, sample a token, and update the PDA stacks.**  
第四步，合并判断、屏蔽无效 logits、采样 token，并更新 PDA 栈。

课件引用：[XGrammar · Dong et al., MLSys 2025](https://arxiv.org/abs/2411.15100)。

> 本页总结：缓存处理多数可预判 token，只对少数依赖完整上下文的 token 做进一步检查。

### Token masking｜Token 掩码
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-34.png]]
**LLM Inference → Output Logits; Structure + Prior Output → Per-token Mask; Masked Logits → Softmax → Prob. Distribution → Sampler → Sampled Token.**  
语言模型推理产生输出 logits；结构约束与此前输出共同确定逐 token 掩码；掩码作用于 logits 后，再经过 softmax 得到概率分布并采样 token。

**Per-token Mask: 1 = allowed, 0 = masked; disallowed logits become `-∞`.**  
逐 token 掩码中，`1` 表示保留，`0` 表示屏蔽；不允许的候选 logits 变为 `-∞`。图中采样结果标为 `3`。

课件引用：[XGrammar · Dong et al., MLSys 2025](https://arxiv.org/abs/2411.15100)。

> 本页总结：掩码在采样前排除不符合结构约束的候选 token。

### Case study: where the speedup comes from｜案例：加速来自哪里
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-35.png]]

**Pushdown Automata · Efficient Mask Generation · Adaptive Token Mask Cache · Matching Stack States · Partial Token Mask · Complete Token Mask.**  
图中依次展示下推自动机、高效掩码生成、自适应 token 掩码缓存、匹配的栈状态、部分掩码与完整掩码。

**Context-independent: Fetched from cache (fast, majority). Context-dependent: Checked at runtime (slow, minority).**  
与上下文无关的多数 token 从缓存读取判断；依赖上下文的少数 token 在运行时检查。

**Caching handles most tokens; persistent stacks support branching; CPU work overlaps GPU inference.**  
缓存处理大多数 token；持久化栈支持分支；CPU 工作与 GPU 推理重叠进行。

课件引用：[XGrammar · Dong et al., MLSys 2025](https://arxiv.org/abs/2411.15100)。

> 本页总结：课件把加速来源归于缓存多数 token、持久化栈表示分支，以及 CPU 与 GPU 的工作重叠。

##  提问 - 什么情况模型无法输出规范的工具调用

当token有限，模型只能拿到固定数量的token，此时还在自动状态机的合法路径上，只生成了一部分JSON

解决：数还剩下多少可以输出的Token， 提前截断


## REST API Calling｜调用 REST API
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-36.png]]
### Libraries expose in-process APIs｜库暴露进程内 API
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-37.png]]
课件中的 `weather_lib.py` 示例代码保持原样：

```python
from typing import Literal
from pydantic import BaseModel

class Weather(BaseModel):
    summary: str
    temperature: float

def get_weather(
    city: str,
    units: Literal["C", "F"] = "F",
) -> Weather:
    return provider.lookup(city, units)
```

代码说明：
定义天气返回类型和 `get_weather` 函数；调用方与函数处于同一进程。`provider` 是课件中的示意依赖，原页没有给出其定义。

**Caller and function share one process — Python supplies the name, arguments, types, and return type.**  
调用方和函数共享一个进程；Python 提供函数名、参数、类型和返回类型。

**Not remotely callable yet — A network client still needs an address, protocol, serialization, and authentication.**  
此时还不能远程调用；网络客户端仍需要地址、协议、序列化与身份认证。

**A library API is a typed programming interface—not a network service.**  
库 API 是带类型的编程接口，不等同于网络服务。

> 本页总结：进程内函数要成为远程可调用服务，还需要网络协议和认证等外层机制。

### REST APIs expose functions over HTTP｜REST API 经 HTTP 暴露函数
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-38.png]]
课件中的 `api.py` 示例代码保持原样：

```python
from typing import Annotated, Literal
from fastapi import FastAPI, Security
from fastapi.security import APIKeyHeader
from weather_lib import Weather, get_weather

app = FastAPI(title="Weather API")
key_header = APIKeyHeader(name="X-API-Key")

@app.get("/weather", operation_id="get_weather")
def weather(
    city: str,
    key: Annotated[str, Security(key_header)],
    units: Literal["C", "F"] = "F",
) -> Weather:
    verify(key)
    return get_weather(city, units)
```

代码说明：
FastAPI 把库函数绑定到 `GET /weather`；
`city`、`units` 作为请求参数，`X-API-Key` 作为请求头。
`verify` 在原页中没有定义。

**GET `/weather`; `city=Pittsburgh`; `units=F`; Header: `X-API-Key`; Response: `Weather` as JSON.**  
示例请求访问 `GET /weather`，传入城市和单位，在请求头附 API key；响应以 JSON 表示 `Weather`。

**FastAPI binds the library function to a REST endpoint and documents its API-key header.**  
FastAPI 将库函数绑定到 REST 端点，并在接口文档中描述 API key 请求头。

课件引用：[FastAPI security and OpenAPI](https://fastapi.tiangolo.com/tutorial/security/)。

> 本页总结：Web 框架把进程内函数包装成 HTTP 操作，并声明请求参数和认证方式。

### REST API servers publish OpenAPI descriptions｜REST API 服务发布 OpenAPI 描述
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-39.png]]

**`paths` → `/weather` → `get` → `operationId: get_weather`; `parameters`: query `city` (required string), query `units` (enum C/F, default F); `security`: `APIKeyHeader`.**  
OpenAPI 中，`GET /weather` 的操作 ID 是 `get_weather`；查询参数 `city` 是必填字符串，`units` 的可选值为 `C/F` 且默认 `F`；安全配置引用 `APIKeyHeader`。

**`components.securitySchemes.APIKeyHeader`: `type: apiKey`, `in: header`, `name: X-API-Key`.**  
安全模式定义说明 API key 放在名为 `X-API-Key` 的请求头中。

**OpenAPI describes the HTTP operation; embedded JSON Schema describes its values.**  
OpenAPI 描述 HTTP 操作，内嵌的 JSON Schema 描述参数值。

课件引用：[FastAPI · generated OpenAPI](https://fastapi.tiangolo.com/tutorial/first-steps/#openapi)。

> 本页总结：OpenAPI 为远程操作提供机器可读的路径、参数及认证描述。

### Coding agents often call REST APIs with curl｜编程 Agent 常用 curl 调用 REST API
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-40.png]]
课件中的命令保持原样；它只是示例，域名和环境变量并非本讲义可直接运行的配置：

```bash
curl -sS -G https://weather.example/weather \
  --data-urlencode "city=Pittsburgh" \
  --data-urlencode "units=F" \
  -H "X-API-Key: $WEATHER_API_KEY"
```

**1 · Read the API description — Select the operation and required parameters.**  
第一步，阅读 API 描述：选择操作与必需参数。
**2 · Construct the command — The shell expands the environment variable; curl sends HTTP.**  
第二步，构造命令：Shell 展开环境变量，curl 发出 HTTP 请求。
**3 · Limit the credential — A coding agent with shell access may also read or misuse that secret.** 
第三步，限制凭据暴露：拥有 Shell 访问权的编程 Agent 也可能读取或误用该密钥。

**Direct REST access is simple, but the agent's shell receives the API credential.**  
直接访问 REST API 简单，但 Agent 的 Shell 会接触 API 凭据。

> 本页总结：直接用 curl 调用 REST 接口的流程清楚，同时也要控制 Shell 中的密钥访问范围。

### 本章总结

从"进程内的库函数"出发，用 Web 框架包成 **HTTP 接口**，再自动生成 **OpenAPI 描述**，让 Agent 能读懂并调用——但用 `curl` 直连会把 **API 密钥暴露给 Agent 的 Shell**。

```
① 库函数           weather_lib.py 的 get_weather()
        ↓ 缺：地址、协议、序列化、认证
② HTTP 接口        FastAPI 包成 GET /weather
        ↓ 缺：机器可读的"说明书"
③ OpenAPI 描述     自动生成路径/参数/类型/认证
        ↓ Agent 由此知道怎么调
④ Agent 调用       curl 发请求
        ↓ 代价
⚠️ 密钥暴露在 Shell 里
```


## MCP｜模型上下文协议

### MCP connects a host to servers｜MCP 连接主机与服务器
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-42.png]]
**MCP Host / AI application → Client A → Local · stdio / Filesystem server.**  
MCP 主机中的 AI 应用经客户端 A，通过本地 stdio 连接文件系统服务器。
**MCP Host / AI application → Client B → Remote · HTTP / Sentry server.**  
同一主机也可经客户端 B，通过远程 HTTP 连接 Sentry 服务器。

**MCP is an alternative agent-facing interface—not a requirement for calling REST APIs.**  
MCP 是面向 Agent 的另一种接口，不是调用 REST API 的前提。

> 本页总结：MCP 结构中，主机通过各自客户端连接本地或远程服务器；直接 REST 调用仍可独立存在。

### FastMCP projects OpenAPI operations as MCP tools｜FastMCP 将 OpenAPI 操作映射为 MCP 工具
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-43.png]]
课件中的代码示例保持原样；其中使用的 `httpx2` 是原页写法:

```python
import httpx2
from fastmcp import FastMCP

spec = httpx2.get(
    "https://weather.example/openapi.json"
).json()

mcp = FastMCP.from_openapi(
    openapi_spec=spec,
    client=httpx2.AsyncClient(
        base_url="https://weather.example"
    ),
    name="Weather MCP",
)
```

代码说明：先获取 OpenAPI 文档，再以它和上游 HTTP 客户端创建 MCP 服务。示意映射为 **OpenAPI operation: `GET /weather` → MCP tool: `get_weather(city, units)`**；即 OpenAPI 操作 `GET /weather` 映射为 MCP 工具 `get_weather(city, units)`。

**By default, FastMCP converts each OpenAPI route into a discoverable MCP tool.**  
按课件所述，FastMCP 默认把每条 OpenAPI 路由转换为可发现的 MCP 工具。

课件引用：[FastMCP · OpenAPI integration](https://gofastmcp.com/integrations/openapi)。

> 本页总结：课件展示了通过 OpenAPI 描述复用现有 REST 接口，将其暴露为 MCP 工具的路径。

### Start MCP with separate credentials｜用独立凭据启动 MCP
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-44.png]]
课件中的代码示例保持原样；`spec` 在本页未重新定义，沿用前页示意：

```python
import os, httpx2
from fastmcp import FastMCP
from fastmcp.server.auth.providers.jwt import StaticTokenVerifier

upstream = httpx2.AsyncClient(
    base_url="https://weather.example",
    headers={"X-API-Key": os.environ["UPSTREAM_API_KEY"]})
mcp_auth = StaticTokenVerifier(tokens={
    os.environ["MCP_API_KEY"]: {"client_id": "course-agent"}})

mcp = FastMCP.from_openapi(
    openapi_spec=spec, client=upstream,
    name="Weather MCP", auth=mcp_auth)
mcp.run(transport="http", port=8001)
```

代码说明：
上游 HTTP 客户端使用 `UPSTREAM_API_KEY`；
MCP 服务验证客户端的 `MCP_API_KEY`。

**`UPSTREAM_API_KEY` authorizes API calls; `MCP_API_KEY` protects the MCP endpoint.**  
`UPSTREAM_API_KEY` 授权访问上游 API；`MCP_API_KEY` 保护 MCP 端点。

**Static tokens are for teaching/development; production deployments should verify JWTs or use OAuth.**  
静态 token 适合教学或开发；课件主张生产部署应验证 JWT 或使用 OAuth。

课件引用：[FastMCP · token verification](https://gofastmcp.com/servers/auth/token-verification)。

> 本页总结：MCP 服务可以分别管理面向客户端和面向上游 API 的两套凭据。

### The MCP client uses its own API key｜MCP 客户端使用自己的 API key
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-45.png]]
```python
import os
from fastmcp import Client

async with Client(
    "https://mcp.example/mcp",
    auth=os.environ["MCP_API_KEY"],
) as client:
    tools = await client.list_tools()
    result = await client.call_tool(
        "get_weather",
        {"city": "Pittsburgh", "units": "F"},
    )
```

代码说明：客户端用 MCP key 连接服务，先列出工具，再调用 `get_weather`；示例没有展示 `result` 的具体值。

**Agent harness / MCP key → MCP server / validate · authorize · dispatch → Weather API / upstream key.**  
Agent 运行框架携带 MCP key 访问 MCP 服务；服务器验证、授权并派发，再用上游 key 请求天气 API。

**Credential brokering: the server accepts one credential and uses a different credential upstream. The model sees neither secret.**  
凭据中介：服务器接收一种凭据，并用另一种凭据访问上游；模型看不到这两种密钥。

**Separate credentials let the MCP server mediate access instead of forwarding its upstream secret.**  
独立凭据让 MCP 服务器中介访问，而无须向 Agent 转交上游密钥。

课件引用：[FastMCP · bearer client authentication](https://gofastmcp.com/clients/auth/bearer)。

> 本页总结：MCP 服务可在客户端与上游 API 之间隔离凭据，同时负责验证与派发工具调用。

### REST APIs and MCP: shared schemas, different contracts｜REST API 与 MCP：共享模式，不同契约
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-46.png]]

| Dimension｜维度 | OpenAPI / HTTP API | MCP |
| --- | --- | --- |
| Shared｜共通部分 | Names, descriptions, and JSON Schema for structured inputs｜名称、描述和结构化输入的 JSON Schema | Names, descriptions, and JSON Schema for structured inputs｜名称、描述和结构化输入的 JSON Schema |
| Discovery｜发现 | Fetch an OpenAPI document｜获取 OpenAPI 文档 | Call `tools/list` at runtime｜运行时调用 `tools/list` |
| Invocation｜调用 | HTTP verb + path + parameters｜HTTP 方法、路径与参数 | `tools/call` over an MCP transport｜经 MCP 传输调用 `tools/call` |
| Authentication｜认证 | Client authenticates to the API｜客户端向 API 认证 | Client authenticates to MCP; upstream auth is separate｜客户端向 MCP 认证，上游认证另行处理 |
| Scope｜范围 | Describes HTTP operations｜描述 HTTP 操作 | Also supports resources, prompts, and extensions｜还支持资源、提示和扩展 |

**OpenAPI describes a web API; MCP standardizes how an AI host discovers and invokes capabilities.**  
OpenAPI 描述 Web API；MCP 标准化 AI 主机发现与调用能力的方式。

> 本页总结：两者都可借结构化模式描述输入，但发现、调用、认证与能力范围不同。

### 本章总结

MCP 是面向 Agent 的**标准化接口层**，让 AI 主机统一"发现并调用"能力，同时把**凭据收口到服务端**。

MCP Host（AI 应用）通过多个 Client 连接不同 Server——本地走 **stdio**（如文件系统），远程走 **HTTP**（如 Sentry）。MCP 只是调用 REST 的**另一种接口，不是前提**。

**复用现有 REST**：FastMCP 读取 OpenAPI 文档后，把每条路由**自动转换**成可发现的 MCP 工具（`GET /weather` → `get_weather(city, units)`），无需重写接口。

**核心价值——凭据中介**：
- 上游客户端持 `UPSTREAM_API_KEY` 访问真实 API
- MCP 服务用 `MCP_API_KEY` 验证客户端
- Agent 只拿 MCP key，**上游密钥不下发，模型两个都看不到**

这正是上一节 `curl` 直连"密钥暴露在 Shell"问题的解法。

## Orchestrating multiple calls｜编排多个调用

### Serial tool-call cost｜串行工具调用的耗时
![[学习笔记/02 Agent AI系统课程/0 CMU Agent AI/02 ToolUse/讲义原图/第-48.png]]
**Generate 0.8s + Weather 1.2s + Generate 0.8s + Calendar 0.9s + Generate 0.8s + Flight 1.1s + Generate 0.8s ≈ 6.4 seconds.**  
依次生成、查天气、再生成、查日历、再生成、查航班、再生成；按图中假设的各阶段耗时相加，约为 6.4 秒。

> 本页总结：串行调用会重复承担模型生成和工具等待的时间。

### Parallel tool calls｜并行工具调用
![[第-49.png]]
**Model → Weather / Calendar / Flights → One round trip / 3 results.**  
模型一次发起天气、日历和航班三个调用；在同一轮等待中收到三个结果。
**Independent calls can share one generation and one wait.**  
互不依赖的调用可以共用一次生成阶段和一次等待阶段。
**Two generation phases plus the slowest tool: `2 × 0.8 + max(1.2, 0.9, 1.1) ≈ 2.8 seconds`.**  
两次生成阶段加上最慢工具的耗时：按本页给定数字约为 2.8 秒。数字是课件中的示意计算，不保证实际系统延迟。

> 本页总结：对独立调用并发执行，可让等待时间接近最慢工具而非各工具耗时之和。

### Parallelize only without dependencies｜只有无依赖时才并行
![[第-50.png]]
**Safe to parallelize: Weather for Pittsburgh · Read today's calendar · Look up flight status.**  
可以并行：查询匹兹堡天气、读取今日日历、查询航班状态。
**Must be sequenced: Find customer ID → Use ID to fetch orders → Refund selected order.**  
必须按顺序执行：找到客户 ID → 用该 ID 查询订单 → 为选中的订单退款。
**Parallelize only independent, safely concurrent calls.**  
只有在调用相互独立且并发执行安全时才并行。

> 本页总结：有数据依赖或带后果的动作需要先确认前一步结果，再决定后一步调用。

### Concurrent execution｜并发执行
![[第-51.png]]
```python
async def execute(call):
    args = json.loads(call.arguments)
    value = await TOOLS[call.name](**args)
    return call.call_id, value

results = await asyncio.gather(
    *(execute(call) for call in function_calls),
    return_exceptions=True,
)
```

代码说明：
`execute` 解析参数并调用工具，返回调用 ID 和结果；
`asyncio.gather` 并发等待多个调用，并把异常留在结果列表中。

**Preserve call IDs when results finish out of order.**  
结果完成顺序不一致时，也要保留调用 ID 以便正确配对。

> 本页总结：并发执行时，调用 ID 比结果位置更可靠地表达结果属于哪次调用。

### 更贵的模型更省钱

1. 更贵的模型更聪明 - 能够选择更好的解决方案
2. 更贵的模型，工具并行调用做的更好 - 原因：强化学习，尽快完成任务是强激励

## Evaluating tool use｜评估工具使用

### Berkeley Function Calling Leaderboard｜伯克利函数调用排行榜
![[第-53.png]]
**Single turn — simple · multiple · parallel · multiple-parallel.**  
单轮：简单调用、多次调用、并行调用和多次并行调用。
**Multi-turn — base · missing function · missing parameter · long context.**  
多轮：基础情形、缺失函数、缺失参数和长上下文。
**Agentic — web search · memory.**  
Agent 场景：网络搜索与记忆。
**Robustness — hallucination measurement · format sensitivity.**  
鲁棒性：幻觉测量与格式敏感性。

课件引用：[Berkeley Function-Calling Leaderboard V4](https://gorilla.cs.berkeley.edu/leaderboard.html)。

> 本页总结：排行榜将函数调用能力拆成单轮、多轮、Agent 场景与鲁棒性等不同维度。

### Evaluate the whole stack｜评估完整链路
![[第-54.png]]

| Level｜层级 | Question｜问题 | Example metric｜示例指标 | Execution?｜需执行？ | Typical failure｜常见失败 |
| --- | --- | --- | --- | --- |
| Selection｜选择 | Right tool?｜工具选对了吗？ | Precision / recall｜精确率／召回率 | No｜否 | Missing or extra call｜漏调或多调 |
| Arguments｜参数 | Right values?｜参数值对吗？ | AST / schema match｜AST／模式匹配 | No｜否 | Wrong field or value｜字段或值错误 |
| Trajectory｜轨迹 | Right order?｜顺序对吗？ | Sequence success｜序列成功率 | Usually｜通常需要 | Bad dependency｜依赖顺序错误 |
| Task｜任务 | Goal achieved?｜目标达成了吗？ | End-to-end success｜端到端成功率 | Yes｜需要 | Plausible wrong answer｜看似合理的错误答案 |

> 本页总结：只检查调用格式不够；还要检查工具选择、参数、调用顺序与任务目标是否真正达成。

### Quality has operational dimensions｜质量还包含运行维度
![[第-55.png]]

**Efficiency — Latency · calls · tokens · cost. A correct agent can still be unusably slow or expensive.**  
效率：延迟、调用次数、token 消耗和成本；即使答案正确，Agent 仍可能因太慢或太贵而不可用。
**Reliability — Timeouts · retries · partial failure. Report task success under realistic provider behavior.**  
可靠性：超时、重试和部分失败；应在真实的提供商行为条件下报告任务成功率。
**Safety — Policy · permissions · side effects. Test adversarial outputs and consequential actions.**  
安全性：策略、权限和副作用；应测试对抗性输出与可能产生重要后果的动作。

> 本页总结：质量评估还需计入效率、可靠性和安全性，而不只看功能正确率。

### Operational tool failures｜工具运行故障
![[第-56.png]]

**Model — wrong tool · bad arguments · ignores result.**  
模型侧：工具选错、参数错误或忽略返回结果。
**Harness — parse · auth · validation · ID mismatch.**  
运行框架侧：解析、认证、验证或调用 ID 匹配失败。
**Provider or tool — timeout · rate limit · execution error.**  
提供商或工具侧：超时、限流或执行错误。

**Production evaluation needs benchmark accuracy and operational failure rates.**  
生产环境评估既需要基准准确率，也需要运行故障率。

本页总结：调用失败可能出现在模型、运行框架或工具提供商的不同环节，应分别统计。

### Provider tool-call error rates｜提供商工具调用错误率
![[第-57.png]]
**Tool Call Error Rate by Provider · Error Rate (%) · August 27, 2026.**  
截图标题为“按提供商统计的工具调用错误率”，纵轴为错误率百分比，悬浮信息日期为 2026 年 8 月 27 日。

**Visible tooltip: Cloudflare 15.1; Venice 4.49; Cloudflare Fast 4.49; Morph 2.97; Mistral (EU) 2.75; “25 more”.**  
可见悬浮框列出 Cloudflare 15.1%、Venice 4.49%、Cloudflare Fast 4.49%、Morph 2.97%、Mistral (EU) 2.75%，并提示另有 25 项未展开。

**Visible provider table: Mistral (ZDR), Baseten, Reka AI, io.net, Decart, Makora (fp4), Baseten Fast, SiliconFlow; Min (%) and other columns partly obscured.**  
可见表格包含这些提供商名称和 `Min (%)` 等列，但悬浮框遮挡了部分表头及数值；不能由这张静态截图还原完整表格或提供商排名。

课件引用：[OpenRouter provider analytics · Aug. 27, 2026](https://openrouter.ai/)。该页数据按课件当时的截图记录，并非当前实时统计。

> 本页总结：课件用错误率曲线说明提供商侧故障也应纳入工具使用评估；静态截图仅支持读取可见日期与局部数据。

## Takeaways｜要点回顾

### Tool use is a layered system｜工具使用是分层系统
![[第-59.png]]
**1 · Capabilities: tools add retrieval, execution, generation, and application actions.**  
能力层：工具增加检索、执行、生成和应用动作。

**2 · Mechanics: schemas enter the prompt; model protocols emit calls; harnesses validate, dispatch, and match results by ID.**  
机制层：模式进入提示；模型协议输出调用；运行框架验证、派发并按 ID 匹配结果。

**3 · Constraints: JSON Schema and grammar masks guarantee form—not semantic correctness.**  
约束层：JSON Schema 与语法掩码保证形式，不保证语义正确。

**4 · Interfaces: direct REST calls and MCP are alternative ways to expose capabilities and manage credentials.**  
接口层：直接 REST 调用与 MCP 是暴露能力和管理凭据的不同方式。

**5 · Systems: orchestrate dependencies and concurrency; evaluate selection, arguments, outcomes, cost, and operational failures.**  
系统层：编排依赖与并发；评估工具选择、参数、结果、成本和运行故障。

> 本页总结：课程把工具使用归纳为从能力到运行评估的五层链路，单一的“函数调用成功”不足以代表整个任务成功。



