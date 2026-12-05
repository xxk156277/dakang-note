"""Checkpoint 恢复行为测试。依赖安装后使用 pytest 运行。"""

import pytest

from app import run_dialogue


@pytest.mark.asyncio
async def test_dialogue_can_resume_from_server_call_checkpoint():
    """首次请求在工具前暂停，恢复请求从 ServerCall 继续并完成。"""

    first_events = [
        event async for event in run_dialogue(
            {"prompt": "把当前楼层标题改成七夕甜蜜好礼", "session_id": "checkpoint-test"}
        )
    ]
    assert any(event["type"] == "interrupt" for event in first_events)

    resumed_events = [
        event
        async for event in run_dialogue(
            {
                "prompt": "",
                "session_id": "checkpoint-test",
                "resume": True,
            }
        )
    ]
    assert any(event["type"] == "tool_result" for event in resumed_events)
    assert any(event["type"] == "final" for event in resumed_events)
