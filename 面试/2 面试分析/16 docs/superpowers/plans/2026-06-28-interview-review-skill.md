# Interview Review Skill Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the overlapping interview review skill with one validated `interview-review` skill that produces local analysis, memory, Feishu documents, and timeline comparisons.

**Architecture:** Keep `SKILL.md` concise and put the detailed output contract in `references/output-contract.md`. Use a static contract test as the RED/GREEN gate, then run the official skill validator before removing the old skill.

**Tech Stack:** Markdown, YAML, Python standard library, Codex personal skills, lark-cli.

## Global Constraints

- Internal Skill names use only letters, numbers, and hyphens.
- User-facing display name is `面试复盘`.
- Local output succeeds independently of Feishu.
- Facts, inferences, and unavailable evidence remain distinct.
- The old skill is removed only after the new skill passes validation.

---

### Task 1: Create a failing contract test

**Files:**
- Create: `docs/superpowers/tests/test_interview_review_skill.py`
- Test target: `/Users/xuxiaokang/.codex/skills/interview-review`

- [ ] **Step 1: Write the contract test**

The test asserts the required frontmatter, local outputs, evidence grading, timeline comparison, Feishu placement and fallback rules.

- [ ] **Step 2: Run it before creating the skill**

Run: `python3 docs/superpowers/tests/test_interview_review_skill.py`

Expected: FAIL because `/Users/xuxiaokang/.codex/skills/interview-review/SKILL.md` does not exist.

### Task 2: Create the minimal skill

**Files:**
- Create: `/Users/xuxiaokang/.codex/skills/interview-review/SKILL.md`
- Create: `/Users/xuxiaokang/.codex/skills/interview-review/references/output-contract.md`
- Create: `/Users/xuxiaokang/.codex/skills/interview-review/agents/openai.yaml`

- [ ] **Step 1: Scaffold with the official skill creator**

Run `init_skill.py interview-review` with `references` resources and the Chinese interface metadata.

- [ ] **Step 2: Write the minimal workflow**

Cover intake, evidence classification, local files, global timeline, Feishu creation and verification, correction propagation, and failure reporting.

- [ ] **Step 3: Run the contract test**

Run: `python3 docs/superpowers/tests/test_interview_review_skill.py`

Expected: PASS.

- [ ] **Step 4: Run the official validator**

Run `quick_validate.py /Users/xuxiaokang/.codex/skills/interview-review` with a Python runtime containing PyYAML.

Expected: validation success.

### Task 3: Retire the overlapping skill and verify discovery

**Files:**
- Delete: `/Users/xuxiaokang/.codex/skills/interview-review-analysis/SKILL.md`
- Delete: `/Users/xuxiaokang/.codex/skills/interview-review-analysis/agents/openai.yaml`
- Delete: `/Users/xuxiaokang/.codex/skills/interview-review-analysis/scripts/create_review_folder.py`

- [ ] **Step 1: Remove the old Skill after GREEN**

Delete only after Task 2 passes both validators.

- [ ] **Step 2: Re-run all checks**

Verify the new Skill remains valid, the old Skill path is absent, and the interface metadata references `$interview-review`.

- [ ] **Step 3: Report deployment**

Return the absolute Skill path and remind the user to reopen Codex if the current session does not refresh Skill discovery automatically.
