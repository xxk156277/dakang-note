

#### 1. 整条链路传递：AbortController / CancelToken

前端
后端、Agent 调度器、LLM 请求、工具调用共用同一个 `AbortSignal`，一按停止，信号向下全线广播。

JS 极简示例：

```js
const controller = new AbortController();

// 用户点击停止
function onUserStop() {
  controller.abort("user_cancel");
}

// 把 signal 一路传给 LLM、所有工具调用
async function runAgent(signal) {
  while (true) {
    // ✅ 检查点：每一轮循环入口先判断
    if (signal.aborted) throw new Error("user cancelled");

    // 调用大模型，带上 signal，中断流式请求
    const llmRes = await streamLLM({ signal });

    if (llmRes.wantTool) {
      // 调用工具，同样传入 signal
      await callTool(llmRes.toolCall, { signal });
    } else {
      break;
    }
  }
}
```

#### 2. 设置检查点（Checkpoint）

每一轮循环，固定位置校验取消标记：

- Agent 循环最开始
- 发起 LLM 请求之前
- 执行工具调用之前
- 工具调用返回之后，进入下一轮之前

一旦检测到取消标记，直接抛出终止异常，不再发起任何新的 LLM / 工具调用，防止继续扣费、产生新副作用。

> 重点：已经发出去的长耗时外部调用（比如调用第三方接口、数据库写入）分两种情况：
> 
> - **支持 signal 的 HTTP 请求**：直接中断连接
> - **不支持中断的外部系统**：只能放弃等待，后续收到返回结果直接丢弃，不要写回会话，防止旧结果窜入新一轮对话

#### 3. 状态机管理任务生命周期

任务状态至少包含：
`pending → running → cancelling → cancelled`

用户点停止：

1. 修改数据库状态为 `cancelling`（持久化，防进程崩溃）
2. 广播取消信号
3. Agent 在检查点捕获，进入清理流程
4. 清理完成，置为 `cancelled`，保存本轮已完成的局部结果（partial state）

#### 4. 副作用补偿（最容易踩坑）

工具分：

- **只读工具**（查询）：即使已经执行，一般无害，直接忽略返回值
- **写操作（非幂等）**：创建文件、下单、发消息、改库。已经触发的操作无法撤回，要记录审计日志，必要时执行反向补偿（undo）逻辑

#### 5. UI / 用户侧反馈

- 立刻禁用停止按钮，展示「正在停止」
- 保留已经输出的片段内容，告诉用户：任务已中断，已完成的步骤已保存
- 隔离会话：防止被中断任务的回调数据污染新对话

