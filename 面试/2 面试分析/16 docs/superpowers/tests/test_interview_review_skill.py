from pathlib import Path
import re


SKILL_DIR = Path.home() / ".codex" / "skills" / "interview-review"
SKILL_FILE = SKILL_DIR / "SKILL.md"
CONTRACT_FILE = SKILL_DIR / "references" / "output-contract.md"
OPENAI_FILE = SKILL_DIR / "agents" / "openai.yaml"


def require(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)


def main() -> None:
    require(SKILL_FILE.exists(), f"missing {SKILL_FILE}")
    require(CONTRACT_FILE.exists(), f"missing {CONTRACT_FILE}")
    require(OPENAI_FILE.exists(), f"missing {OPENAI_FILE}")

    skill = SKILL_FILE.read_text(encoding="utf-8")
    contract = CONTRACT_FILE.read_text(encoding="utf-8")
    openai = OPENAI_FILE.read_text(encoding="utf-8")
    combined = skill + "\n" + contract

    require(re.search(r"^name:\s*interview-review$", skill, re.MULTILINE), "invalid skill name")
    require(re.search(r"^description:\s*Use when", skill, re.MULTILINE), "description must start with Use when")

    required_terms = [
        "面试对话",
        "总结材料",
        "AGENT_MEMORY.md",
        "面试问题剖析.md",
        "时间线",
        "lark-doc",
        "lark-drive",
        "面试复盘",
        "回读",
        "用户补充",
        "不覆盖",
        "本地文件",
    ]
    for term in required_terms:
        require(term in combined, f"missing required contract term: {term}")

    evidence_rules = [
        "没有音频",
        "不能评价语速",
        "计划不能写成结果",
        "飞书失败",
    ]
    for rule in evidence_rules:
        require(rule in combined, f"missing evidence or fallback rule: {rule}")

    require('display_name: "面试复盘"' in openai, "wrong display name")
    require("$interview-review" in openai, "default prompt must reference $interview-review")

    print("PASS: interview-review skill contract")


if __name__ == "__main__":
    main()
