---
name: comet-verify
description: "Comet 阶段 4：验证与收尾。用 /comet-verify 调用。验证实现符合设计，处理开发分支。"
---

# Comet 阶段 4：验证与收尾（Verify）

## 前置条件

- 代码已提交（阶段 3 完成）
- tasks.md 全部任务已完成

## 步骤

### 0. 入口状态验证（Entry Check）

执行入口验证：

```bash
COMET_SEARCH_ROOTS=("." "$HOME/.claude/skills" "$HOME/.codex/skills" "$HOME/.cursor/skills")
COMET_STATE="${COMET_STATE:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-state.sh' -type f -print -quit 2>/dev/null)}"
COMET_GUARD="${COMET_GUARD:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-guard.sh' -type f -print -quit 2>/dev/null)}"
bash "$COMET_STATE" check <change-name> verify
```

验证通过后继续 Step 1。验证失败时脚本会输出具体失败原因。

### 1. 改动规模评估

执行规模评估：

```bash
bash "$COMET_STATE" scale <change-name>
```

脚本自动统计任务数、增量规格数、变更文件数，判断使用 light 或 full 验证模式，并设置 verify_mode 字段。

验证开始前，按 `comet/reference/dirty-worktree.md` 协议检查并处理未提交改动。verify 阶段的特殊处理：

1. 若 dirty diff 属于当前 change 且涉及实现、测试、tasks、delta spec 或 design doc 变更，不在 verify 阶段直接修复或提交；先记录失败并回退到 build 阶段
2. 若 dirty diff 只是 verify 本阶段产物（例如验证报告草稿、分支处理记录），可继续在 verify 阶段完成并记录状态
3. 若 dirty diff 已实现但 tasks.md 未勾选，视为 build 状态滞后；先记录失败并回退到 build 阶段，由 `/comet-build` 验证实现、补勾任务并提交

回退到 build 阶段：

```bash
bash "$COMET_STATE" transition <change-name> verify-fail
```

注意：如果 build 阶段每个任务都已提交，脚本基于工作区 diff 的文件数可能低估改动规模。此时必须读取 plan 文件头的 `base-ref` 并用提交区间复核：

```bash
PLAN=$(bash "$COMET_STATE" get <change-name> plan)
BASE_REF=$(grep '^base-ref:' "$PLAN" 2>/dev/null | head -1 | sed 's/^base-ref: *//')
git diff --stat "$BASE_REF"...HEAD
```

若提交区间显示改动超过轻量阈值（> 5 个文件、跨模块协调、或 delta spec 超过 1 个 capability），手动设置为完整验证：

```bash
bash "$COMET_STATE" set <change-name> verify_mode full
```

### 2a. 轻量验证（小改动）

当规模评估结果为"小"时，跳过 `openspec-verify-change`，直接执行以下检查：

1. tasks.md 全部任务已完成 `[x]`
2. 改动文件与 tasks.md 描述一致（`git diff --stat` / `git diff --cached --stat` / `git diff --stat <base-ref>...HEAD` 对照 tasks 内容）
3. 编译通过（执行项目对应的构建命令，如 `npm run build`、`mvn compile`、`cargo build` 等）
4. 相关测试通过
5. 无明显安全问题（无硬编码密钥、无新增 unsafe 操作）

**通过标准**：5 项全部 OK，无 CRITICAL 问题。

**不通过时**：报告失败项，记录失败并回退到 build 阶段，然后调用 `/comet-build` 修复。

```bash
bash "$COMET_STATE" transition <change-name> verify-fail
```

**报告格式**：简表列出 5 项检查结果 + PASS/FAIL。

**跳过项**（不在轻量验证中检查）：
- spec scenario 覆盖率
- design doc 一致性深度比对
- code pattern consistency 建议
- delta spec 与 design doc 漂移检测

### 2b. 完整验证（大改动）

当规模评估结果为"大"时：

**立即执行：** 使用 Skill 工具加载 `openspec-verify-change` 技能。禁止跳过此步骤。

技能加载后，按其指引验证。检查项：
1. tasks.md 全部任务已完成（`[x]`）
2. 实现符合 design.md 设计决策
3. 实现符合 brainstorming 设计文档
4. 能力规格场景全部通过
5. proposal.md 目标已满足
6. delta spec 与 design doc 无矛盾（若 Build 阶段有增量修改 spec，检查 design doc 是否有对应记录）
7. `docs/superpowers/specs/` 关联的设计文档可定位（文件存在且与当前 change 相关）

验证不通过时：报告缺失项，记录失败并回退到 build 阶段，然后调用 `/comet-build` 补充。

```bash
bash "$COMET_STATE" transition <change-name> verify-fail
```

**Spec 漂移处理**：
- 若检查项 6 发现矛盾（delta spec 有内容但 design doc 未体现），提示用户：
  - 选项 A：在 design doc 追加 "Implementation Divergence" 节记录偏差原因
  - 选项 B：回退到 Build 阶段，补充 brainstorming 更新 design doc
  - 选项 C：确认偏差可接受，继续验证（归档时 design doc 将标记为 `superseded-by-main-spec`）

### 3. 生成 PatchRegressionResult

轻量验证或完整验证通过后，必须补齐 Agent4 的回归证据链。没有 Agent1 回归证据时，不得进入归档。

1. 定位 build 阶段产出的 `PatchCandidate`：

```text
.yuan-sheng/<name>/agent4/patch-candidate.json
```

2. 运行或导入 Agent1 `patch_regression` 结果。允许使用外部 Agent1 产物，但必须能追溯到当前 `PatchCandidate`。
3. 将 Agent1 输出归一化为 `PatchRegressionResult`：

```bash
node tools/ysclaw-agent4-tools.js normalize-regression \
  <agent1-patch-regression-result.json> \
  .yuan-sheng/<name>/agent4/patch-regression-result.json
```

4. 校验结构约束和标识一致性：

```bash
node tools/ysclaw-agent4-tools.js validate \
  patch-regression-result \
  .yuan-sheng/<name>/agent4/patch-regression-result.json
```

如回归失败，记录失败项，运行：

```bash
bash "$COMET_STATE" transition <change-name> verify-fail
```

然后调用 `/comet-build` 修复，不得继续归档。

### 4. 收尾（Superpowers）

**立即执行：** 使用 Skill 工具加载 `finishing-a-development-branch` 技能。禁止跳过此步骤。

如 `finishing-a-development-branch` 不可用，停止流程并提示安装或启用 Superpowers 技能，不要用普通对话替代该步骤。

技能加载后，按其指引收尾。分支处理选项：
1. 本地合并到主分支
2. 推送并创建 PR
3. 保持分支（稍后处理）
4. 丢弃工作

**确认项**：
- 全部测试通过
- 无硬编码密钥或安全问题

### 5. 生成测试报告并记录验证证据

测试报告必须落盘到 `.yuan-sheng/<change-name>/reports/test-report.md`，并在 `.comet.yaml` 中记录；分支处理完成后也必须写入状态字段。不要手动设置 `verify_result: pass`，通过 guard 自动流转。

测试报告必须至少包含这些一级或二级标题：

- `测试报告`
- `测试范围`
- `执行命令`
- `测试结果`
- `Agent1 回归证据`

```bash
mkdir -p .yuan-sheng/<change-name>/reports
# 将本次验证结论写入：
# .yuan-sheng/<change-name>/reports/test-report.md

bash "$COMET_STATE" set <change-name> verification_report .yuan-sheng/<change-name>/reports/test-report.md
bash "$COMET_STATE" set <change-name> branch_status handled
```

## 退出条件

- 测试报告已生成，包含测试范围、执行命令、测试结果和 Agent1 回归证据
- `PatchRegressionResult` 已由 Agent1 `patch_regression` 运行或导入结果生成，并通过结构约束校验
- 分支已处理
- `.comet.yaml` 中 `verification_report` 指向 `.yuan-sheng/<change-name>/reports/test-report.md`
- `.comet.yaml` 中 `branch_status: handled`
- **阶段守卫**：运行 `bash "$COMET_GUARD" <change-name> verify --apply`，全部 PASS 后通过 `comet-state transition verify-pass` 自动流转到 `phase: review`

验证和分支处理均完成后，运行 guard 自动流转：

```bash
bash "$COMET_GUARD" <change-name> verify --apply
```

状态文件自动更新为 `phase: review`、`verify_result: pass`、`verified_at: YYYY-MM-DD`，并重置 `review_result: pending`。

## 自动流转

退出条件满足后，**无需等待用户再次输入**，直接执行下一阶段：

> **REQUIRED NEXT SKILL:** 调用 `comet-review` skill 进入独立 OpenCode 补丁审核阶段。
