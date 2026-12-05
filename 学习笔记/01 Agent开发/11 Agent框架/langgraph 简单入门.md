
## 一、先记住一张概念地图

LangGraph 的核心模型可以浓缩为：

```text
输入 State
   ↓
StateGraph 根据边决定控制流
   ↓
节点函数读取 State，返回 State 更新
   ↓
Reducer 合并多个节点的更新
   ↓
得到最终 State；必要时由 Checkpointer 保存
                         ↓
                  interrupt 暂停并等待人工
```

几个概念的职责边界：

| 概念 | 负责什么 | L1 中的体现 |
| --- | --- | --- |
| State Schema | 定义状态形状与类型 | Zod `StateDefinition` |
| Node | 执行业务逻辑并返回状态更新 | `nodeA`、`nodeB` |
| Edge | 描述控制流 | `addEdge`、`START`、`END` |
| Reducer | 合并同一字段的多次更新 | `left.concat(right)` |
| Conditional Edge | 独立计算下一节点 | `routeFromA` |
| Command | 一次表达状态更新和跳转 | `update + goto` |
| Checkpointer | 按线程保存和恢复图状态 | `MemorySaver` + `thread_id` |
| Interrupt | 暂停执行，等待外部输入 | `interrupt()` + `resume` |

最重要的一句话：**边传递的是控制流，节点返回的是状态更新；状态本身不是沿边“传过去”的消息。**

## 二、统一运行模型

### 1. 定义状态

```ts
const StateDefinition = z.object({
  nlist: z.array(z.string()),
});

type State = z.infer<typeof StateDefinition>;
```

`StateDefinition` 是运行时校验/图定义使用的 Schema，`State` 是从 Schema 推导出的 TypeScript 类型。L1 使用 `nlist` 记录每一步产生的字符串。

### 2. 定义节点

```ts
function nodeA(state: State) {
  return { nlist: ['Node A: hello world'] };
}
```

节点接收当前状态，但通常只返回自己要更新的字段，而不是手动构造完整状态。图运行时负责把这个更新合并进整体状态。

### 3. 构建并编译图

```ts
const graph = new StateGraph(StateDefinition)
  .addNode('a', nodeA)
  .addEdge(START, 'a')
  .addEdge('a', END)
  .compile();
```

`START` 和 `END` 分别表示入口与结束。`compile()` 将节点和边组装成可执行图；之后通过 `graph.invoke(inputState)` 运行。

## 三、示例一：最小图与节点

执行路径是：

```text
START → a → END
```

初始状态为 `{ nlist: ['你好，Node A，你怎么样？'] }`。节点 `a` 读取它，然后返回新的 `nlist` 更新，最终得到图运行结束时的状态。

这个例子解决三个基础问题：

1. 图的最小组成单位是“状态 + 节点 + 边”。
2. 节点本质上是接收状态、返回更新的函数。
3. `invoke()` 的结果是最终状态，而不是某个节点的返回值本身。

## 四、示例二：并行执行与 Reducer

执行结构：

```text
          → b → bb →
START → a             d → END
          → c → cc →
```

`a` 完成后，`b` 和 `c` 处于同一层，因此可以并行运行。随后 `bb` 和 `cc` 也分别运行，二者都指向 `d`。

### 为什么必须有 Reducer

多个节点都会更新 `nlist`：`b` 返回 `['B']`，`c` 返回 `['C']`。如果没有合并规则，多个更新无法明确如何写入同一个字段。

L1 注册的 Reducer 是：

```ts
fn: (left, right) => left.concat(right)
```

因此多个更新会被追加，而不是互相覆盖。`default: () => []` 负责在没有初始值时提供默认数组。

需要注意：并行节点的完成顺序可能影响数组中追加项的顺序；不要把并行结果顺序当成业务排序依据，除非框架和业务额外保证了顺序。

### 一条容易混淆的边界

- `a → b` 是控制流关系，不是把 `a` 的返回值直接作为参数传给 `b`。
- `b`、`c` 的更新会在后续步骤开始前合并到共享 State。
- `bb`、`cc` 读取的是合并后的状态。

## 五、示例三：两种条件路由

### 方案 A：`addConditionalEdges`

节点 `a` 只负责读取最后一个输入并更新状态，`routeFromA` 单独负责决定下一步：

```text
START → a → routeFromA
             ├─ b → END
             ├─ c → END
             └─ END
```

优点是关注点分离：节点负责业务处理，路由函数负责流程选择。路由函数必须返回图中允许的目标节点名，例如 `b`、`c` 或 `END`。

### 方案 B：节点返回 `Command`

节点内部同时返回：

```ts
return new Command({
  update: { nlist: [...] },
  goto: nextNode,
});
```

`update` 表示状态更新，`goto` 表示下一节点。这个方案适合“判断结果和下一步动作天然属于同一个节点”的场景，但节点同时承担业务和路由职责，复杂后可能不如独立路由清晰。

使用 `Command` 时，示例通过 `.addNode('a', nodeA, { ends: ['b', 'c'] })` 声明可能的目标；图中不再添加 `a → b/c` 的普通边。

### 选择建议

- 路由规则希望独立测试、独立演进：优先 `addConditionalEdges`。
- 节点执行后立即决定跳转，且需要同时更新状态：可以使用 `Command`。
- 无论哪种方式，目标名称必须与图中的节点名一致。

## 六、示例四：Checkpointer、线程与短期记忆

```ts
const memory = new MemorySaver();
const graph = new StateGraph(StateDefinition)
  // 添加节点和边。
  .compile({ checkpointer: memory });
```

运行时传入：

```ts
const config = {
  configurable: { thread_id: threadId },
};

await graph.invoke(inputState, config);
```

这里的关键不是变量名 `memory`，而是 **checkpointer + thread_id**：

- Checkpointer 保存图执行过程中的状态。
- `thread_id` 标识一条独立的执行线程。
- 相同 `thread_id` 的多次调用可以关联到同一条状态历史。
- 不同 `thread_id` 之间互不混淆。

这属于“按线程的短期执行记忆”，不是自动从对话中提炼长期用户画像。生产环境还需要根据持久化介质、生命周期、并发和数据清理策略选择合适的 Checkpointer。

## 七、示例五：Interrupt 与人在环路

异常输入时，`nodeA` 调用：

```ts
const admin = interrupt({
  message: `意外输入 ${select}！是否继续？`,
});
```

运行流程：

```text
graph.invoke(输入, config)
        ↓
     interrupt()
        ↓
返回 __interrupt__，执行暂停
        ↓
人工读取提示并作答
        ↓
graph.invoke(new Command({ resume: human }), config)
        ↓
恢复执行并得到最终 State
```

L1 的示例使用 `MemorySaver`，因为暂停后必须能找到原来的线程状态。恢复时必须使用同一个 `thread_id`，否则无法回到原来的执行上下文。

### 必须记住的细节

1. 中断结果通过 `__interrupt__` 暴露，示例用 `hasInterrupt()` 判断。
2. 恢复不是重新开始一次普通业务请求，而是使用 `Command({ resume })` 继续原来的图执行。
3. 示例特别提示：节点可能从头重新执行，因此节点应尽量保持幂等；外部副作用要避免在可重放位置重复发生。
4. 人工拒绝时，示例把状态更新为 `q` 并跳转到 `END`。

## 八、六个示例串起来看

```text
State Schema
    ↓
单节点：理解“节点读 State、返回更新”
    ↓
并行：理解多更新与 Reducer
    ↓
条件边 / Command：理解控制流决策
    ↓
Checkpointer + thread_id：让执行状态可恢复
    ↓
Interrupt + resume：把人工审批接入可恢复流程
```

从工程角度看，L1 不是 6 个孤立 API，而是在逐步建立一个可恢复工作流的骨架：**状态是数据平面，边和路由是控制平面，Checkpointer 提供恢复能力，Interrupt 提供人工控制点。**

## 九、复习时最容易犯的错误

### 1. 忘记 Reducer

并行节点同时更新同一个字段时，必须明确合并策略。数组追加、数值累加、覆盖写入、按 key 合并，业务含义都不同。

### 2. 把边当成数据传递机制

边只描述下一步运行谁。节点之间共享的是图 State，不是通过边直接传参。

### 3. 把 Checkpointer 当作长期记忆

Checkpointer 解决的是图执行状态的保存与恢复；长期用户记忆通常需要单独的 Store、数据库或业务服务。

### 4. 恢复中断时更换线程 ID

这会导致恢复不到原来的暂停点。恢复调用必须携带原线程配置。

### 5. 忽略重放与副作用

发送邮件、扣款、写入外部系统等动作如果位于可能重跑的节点中，必须设计幂等键、去重或事务边界。

## 十、建议的自测题

1. 为什么 `b`、`c` 并行更新 `nlist` 时需要 Reducer？
2. `addConditionalEdges` 与 `Command({ goto })` 的职责边界有什么差异？
3. 为什么 `thread_id` 是 Checkpointer 能区分多条会话的关键？
4. 中断后为什么要用 `Command({ resume })`，而不是再次传入原始输入？
5. 如果 `nlist` 改成对象，如何设计“按 key 合并”的 Reducer？
6. 如果节点调用了外部支付接口，如何防止中断恢复或重放造成重复支付？

## 十一、一句话总结

**LangGraph 用 StateGraph 编排节点和控制流，用 Reducer 合并状态更新，用 Checkpointer 按 `thread_id` 保存可恢复执行，用 Interrupt + resume 把人工决策嵌入工作流。**
