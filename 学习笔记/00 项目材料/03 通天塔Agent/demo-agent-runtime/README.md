# 通天塔 Agent Runtime Mock Demo

这是一个最小闭环 Demo，复刻通天塔后端的核心逻辑，并额外演示 LangGraph Checkpoint 恢复：

```text
首次请求 → Observer → LangGraph → Function Call → Checkpoint 暂停
恢复请求 → thread_id → 从 ServerCall 继续 → Mock MCP Tool → 最终回答
```

本 Demo 不连接真实 Babel 服务。模型调用、Function Call、MCP Client/Server 和业务工具全部是 Mock。

## 运行

```bash
# 安装依赖
python3 -m pip install -r requirements.txt

# 启动服务
uvicorn app:app --reload
```

## 调用

```bash
curl -N -X POST http://127.0.0.1:8000/v2/dialogue/stream \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"把当前楼层标题改成七夕甜蜜好礼","page_id":"page_demo","session_id":"session_demo"}'
```

首次请求会看到 `model`、`tool_call`、`interrupt` 事件。带相同 `session_id` 并设置 `resume: true` 再请求，会从 `server_call` 节点继续，看到 `tool_result`、`final` 事件。

```bash
# 使用相同 session_id 从 Checkpoint 恢复
curl -N -X POST http://127.0.0.1:8000/v2/dialogue/stream \
  -H 'Content-Type: application/json' \
  -d '{"resume":true,"session_id":"session_demo"}'
```

## 与真实项目的对应关系

| Demo | 通天塔后端概念 |
| --- | --- |
| `Observer` | 会话消息和 page_id 等业务上下文 |
| `build_graph` | LangGraph 状态机 |
| `MockModel` | 大模型客户端和 Function Call |
| `MockMCPClient/Server` | MCP Client/Server |
| `EditFloor`、`ReadPageInfo` | Babel 页面工具 |
| SSE `/v2/dialogue/stream` | 对话流式接口 |

Demo 现在包含 LangGraph MemorySaver Checkpoint，并在 `server_call` 前暂停；仍不包含事务回滚、独立 Intent Router 或 Supervisor 多 Agent。
