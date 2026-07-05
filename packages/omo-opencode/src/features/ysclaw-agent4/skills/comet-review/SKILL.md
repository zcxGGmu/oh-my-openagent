---
name: comet-review
description: "Comet 阶段 5：独立 OpenCode 补丁审核。用 /comet-review 调用。使用单独 OpenCode 会话审核补丁质量，审核通过后才能归档。"
---

# Comet 阶段 5：独立补丁审核（Review）

## 前置条件

- `/comet-verify` 已通过
- `openspec/changes/<name>/.comet.yaml` 中 `phase: review`
- `verify_result: pass`
- `.yuan-sheng/<name>/agent4/patch.diff`、`patch-candidate.json`、`patch-regression-result.json` 和测试报告均已存在

## 步骤

### 0. 入口状态验证（Entry Check）

```bash
COMET_SEARCH_ROOTS=("." "$HOME/.claude/skills" "$HOME/.codex/skills" "$HOME/.cursor/skills")
COMET_STATE="${COMET_STATE:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-state.sh' -type f -print -quit 2>/dev/null)}"
COMET_GUARD="${COMET_GUARD:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-guard.sh' -type f -print -quit 2>/dev/null)}"
bash "$COMET_STATE" check <change-name> review
```

验证失败时按脚本输出修复，不得直接进入归档。

### 1. 显式跳过审核（可选）

默认必须审核。只有用户明确要求跳过时，才能记录 skip：

```bash
mkdir -p .yuan-sheng/<change-name>/reviews
# 写入 skip 说明到 .yuan-sheng/<change-name>/reviews/opencode-patch-review.md
# 写入 {"reviewResult":"skipped", ...} 到 .yuan-sheng/<change-name>/reviews/opencode-patch-review.json
bash "$COMET_STATE" set <change-name> review_mode skip
bash "$COMET_STATE" set <change-name> review_result skipped
bash "$COMET_STATE" set <change-name> review_report .yuan-sheng/<change-name>/reviews/opencode-patch-review.md
bash "$COMET_STATE" set <change-name> review_json .yuan-sheng/<change-name>/reviews/opencode-patch-review.json
bash "$COMET_STATE" set <change-name> reviewed_at "$(date +%Y-%m-%d)"
```

跳过报告必须说明原因。不要静默跳过。

### 2. 启动独立 OpenCode 审核会话

打开一个单独的 OpenCode 会话，以 reviewer 角色审查当前补丁。不要让当前实现会话自评替代该步骤。

传给 reviewer 的上下文只包含事实来源：

- `openspec/changes/<change-name>/proposal.md`
- `openspec/changes/<change-name>/design.md`
- `openspec/changes/<change-name>/tasks.md`
- `.comet.yaml` 中记录的 `design_doc` 和 `plan`
- `.yuan-sheng/<change-name>/agent4/patch.diff`
- `.yuan-sheng/<change-name>/agent4/patch-candidate.json`
- `.yuan-sheng/<change-name>/agent4/patch-regression-result.json`
- `.yuan-sheng/<change-name>/reports/test-report.md`

Reviewer 只做审核，不修改代码。审核重点：

1. 补丁是否准确解决需求或 RootCauseBlueprint 指向的根因
2. 变更是否最小、清晰、符合现有模式
3. 测试和 Agent1 回归证据是否足够支撑结论
4. Agent4 结构化产物与 Git diff 是否一致
5. 是否存在安全、权限、路径、命令执行或交接风险

### 3. 记录审核产物

审核结果必须写入：

```text
.yuan-sheng/<change-name>/reviews/opencode-patch-review.md
.yuan-sheng/<change-name>/reviews/opencode-patch-review.json
```

Markdown 报告必须至少包含这些一级或二级标题：

- `OpenCode 补丁审核报告`
- `审核范围`
- `审核结果`
- `发现问题`
- `结论`

JSON sidecar 至少包含：

```json
{
  "reviewResult": "pass",
  "reviewedBy": "opencode-review-session",
  "reviewedAt": "2026-06-20",
  "baseRef": "base",
  "headRef": "head",
  "diffHash": "sha256-of-agent4-patch-diff",
  "findings": []
}
```

`reviewResult` 只允许 `pass`、`fail`、`needs-changes` 或 `skipped`。

记录状态：

```bash
bash "$COMET_STATE" set <change-name> review_report .yuan-sheng/<change-name>/reviews/opencode-patch-review.md
bash "$COMET_STATE" set <change-name> review_json .yuan-sheng/<change-name>/reviews/opencode-patch-review.json
bash "$COMET_STATE" set <change-name> review_result <pass|fail|needs-changes|skipped>
bash "$COMET_STATE" set <change-name> reviewed_at "$(date +%Y-%m-%d)"
```

### 4. 处理审核结果

通过时：

```bash
bash "$COMET_GUARD" <change-name> review --apply
```

状态将流转为 `phase: archive`。

不通过时：

```bash
bash "$COMET_STATE" transition <change-name> review-fail
```

这会回到 `phase: build`。修复后必须重新 verify，再重新开独立审核会话。不要在旧审核报告上覆盖通过结论。

## 退出条件

- `.yuan-sheng/<change-name>/reviews/opencode-patch-review.md` 已生成并包含必需标题
- `.yuan-sheng/<change-name>/reviews/opencode-patch-review.json` 已生成
- `.comet.yaml review_result` 为 `pass`，或用户显式 `review_mode: skip` 且 `review_result: skipped`
- `bash "$COMET_GUARD" <change-name> review --apply` 通过并将状态改为 `phase: archive`

## 自动流转

审核门禁通过后，**无需等待用户再次输入**，直接执行下一阶段：

> **REQUIRED NEXT SKILL:** 调用 `comet-archive` skill 进入归档阶段。
