"""通天塔 Agent Runtime 的最小 Mock Demo。"""

from __future__ import annotations

import asyncio
import json
from dataclasses import dataclass, field
from typing import Any, AsyncIterator, TypedDict

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph


class DialogueRequest(TypedDict, total=False):
    """对话请求的最小业务字段。"""

    prompt: str
    page_id: str
    session_id: str
    resume: bool


class AgentState(TypedDict, total=False):
    """LangGraph 在一次请求内传递的状态。"""

    observer: "Observer"
    messages: list[dict[str, Any]]
    tool_call: dict[str, Any] | None
    tool_result: dict[str, Any] | None
    final_text: str
    events: list[dict[str, Any]]


@dataclass
class Observer:
    """Mock 会话容器：保存消息和当前页面上下文。"""

    session_id: str
    context: dict[str, Any]
    messages: list[dict[str, Any]] = field(default_factory=list)


class MockModel:
    """Mock 大模型：根据文本决定是否生成 Function Call。"""

    async def invoke(self, messages: list[dict[str, Any]]) -> dict[str, Any]:
        user_text = messages[-1]["content"]
        if "标题" in user_text or "楼层" in user_text:
            title = user_text.split("改成", 1)[-1].strip(" 。")
            return {
                "type": "tool_call",
                "name": "EditFloor",
                "arguments": {"floor_id": "floor_demo", "title": title},
            }
        return {"type": "text", "content": f"Mock 模型已理解：{user_text}"}

    async def summarize(self, messages: list[dict[str, Any]]) -> str:
        result = messages[-1]["content"]
        return f"Mock 模型：{result}"


class MockMCPServer:
    """Mock MCP Server：注册并执行 Babel 工具，但不调用真实后端。"""

    async def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        if name == "ReadPageInfo":
            return {"ok": True, "message": "已执行 ReadPageInfo", "data": {"page_id": "page_demo"}}
        if name == "EditFloor":
            return {
                "ok": True,
                "message": f"已执行 EditFloor：楼层 {arguments['floor_id']} 标题改为“{arguments['title']}”",
            }
        return {"ok": False, "message": f"Mock MCP 不支持工具：{name}"}


class MockMCPClient:
    """Mock MCP Client：模拟 Client 到 Server 的工具调用边界。"""

    def __init__(self, server: MockMCPServer) -> None:
        self.server = server

    async def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        await asyncio.sleep(0)
        return await self.server.call_tool(name, arguments)


model = MockModel()
mcp_client = MockMCPClient(MockMCPServer())


async def function_call(state: AgentState) -> AgentState:
    """调用 Mock 模型，模拟 LangGraph 的 FunctionCallState。"""

    response = await model.invoke(state["messages"])
    events = state.get("events", []) + [{"type": "model", "data": response}]
    if response["type"] == "tool_call":
        return {"tool_call": response, "events": events}
    return {"final_text": response["content"], "events": events}


async def server_call(state: AgentState) -> AgentState:
    """通过 Mock MCP Client 执行工具，模拟 ServerCallState。"""

    call = state["tool_call"]
    result = await mcp_client.call_tool(call["name"], call["arguments"])
    events = state.get("events", []) + [
        {"type": "tool_call", "data": call},
        {"type": "tool_result", "data": result},
    ]
    messages = state["messages"] + [{"role": "tool", "content": json.dumps(result, ensure_ascii=False)}]
    return {"tool_result": result, "messages": messages, "events": events, "tool_call": None}


async def simple_call(state: AgentState) -> AgentState:
    """生成最终回答，模拟 SimpleCallState。"""

    result = state.get("tool_result")
    text = state.get("final_text") or await model.summarize(
        state["messages"] + [{"role": "tool", "content": result["message"]}]
    )
    return {"final_text": text, "events": state.get("events", []) + [{"type": "final", "data": text}]}


def route_after_model(state: AgentState) -> str:
    """根据模型是否产生 Tool Call 决定下一状态。"""

    return "server_call" if state.get("tool_call") else "simple_call"


def build_graph():
    """构造带 Checkpoint、并在工具执行前暂停的状态图。"""

    graph = StateGraph(AgentState)
    graph.add_node("function_call", function_call)
    graph.add_node("server_call", server_call)
    graph.add_node("simple_call", simple_call)
    graph.add_edge(START, "function_call")
    graph.add_conditional_edges("function_call", route_after_model)
    graph.add_edge("server_call", "simple_call")
    graph.add_edge("simple_call", END)
    # MemorySaver 仅用于 Demo；生产环境可替换成数据库 Checkpointer。
    return graph.compile(checkpointer=MemorySaver(), interrupt_before=["server_call"])


runtime_graph = build_graph()


async def run_dialogue(request: DialogueRequest) -> AsyncIterator[dict[str, Any]]:
    """运行一次 Agent，并按事件顺序输出给 SSE。"""

    session_id = request.get("session_id", "session_demo")
    config = {"configurable": {"thread_id": session_id}}
    if request.get("resume"):
        # 传 None 表示从 thread_id 对应的最新 Checkpoint 继续执行。
        result = await runtime_graph.ainvoke(None, config)
    else:
        observer = Observer(
            session_id=session_id,
            context={"page_id": request.get("page_id", "page_demo")},
            messages=[{"role": "user", "content": request["prompt"]}],
        )
        state: AgentState = {"observer": observer, "messages": observer.messages, "events": []}
        result = await runtime_graph.ainvoke(state, config)

    events = list(result.get("events", []))
    if result.get("__interrupt__"):
        events.append({
            "type": "interrupt",
            "data": {"reason": "等待确认后执行 MCP 工具", "thread_id": session_id, "resume": True},
        })
    for event in events:
        yield event


app = FastAPI(title="Mock Babel Agent Runtime")


@app.post("/v2/dialogue/stream")
async def dialogue_stream(request: DialogueRequest) -> StreamingResponse:
    """提供与通天塔类似的 SSE 对话接口。"""

    async def event_stream() -> AsyncIterator[str]:
        async for event in run_dialogue(request):
            yield f"event: {event['type']}\ndata: {json.dumps(event['data'], ensure_ascii=False)}\n\n"
        yield "event: end\ndata: {}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
