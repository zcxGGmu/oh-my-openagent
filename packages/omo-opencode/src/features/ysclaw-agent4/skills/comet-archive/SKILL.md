---
name: comet-archive
description: "Comet 阶段 6：归档。用 /comet-archive 调用。同步 delta spec 到主 spec，归档 change。"
---

# Comet 阶段 6：归档（Archive）

## 前置条件

- 验证已通过（阶段 4 完成）
- 独立 OpenCode 补丁审核已通过（阶段 5 完成），或用户显式设置 `review_mode: skip` 并记录跳过原因
- 分支已处理
- `openspec/changes/<name>/.comet.yaml` 中 `verify_result: pass`
- `openspec/changes/<name>/.comet.yaml` 中 `review_result: pass`，或 `review_mode: skip` 且 `review_result: skipped`

## 步骤

### 0. 入口状态验证（Entry Check）

执行入口验证：

```bash
COMET_SEARCH_ROOTS=("." "$HOME/.claude/skills" "$HOME/.codex/skills" "$HOME/.cursor/skills")
COMET_STATE="${COMET_STATE:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-state.sh' -type f -print -quit 2>/dev/null)}"
COMET_ARCHIVE="${COMET_ARCHIVE:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-archive.sh' -type f -print -quit 2>/dev/null)}"
bash "$COMET_STATE" check <name> archive
```

验证通过后继续 Step 1。验证失败时脚本会输出具体失败原因。

### 1. 生成 Agent5 交接包

归档前必须生成并校验 `VerifiedPatchPackage`。这是 Agent4 生命周期的最终交付物，不能只用验证报告或 Git diff 摘要替代。

```bash
mkdir -p .yuan-sheng/<name>/agent5
node tools/ysclaw-agent4-tools.js package \
  .yuan-sheng/<name>/agent3/root-cause-blueprint.json \
  .yuan-sheng/<name>/agent4/patch-plan.json \
  .yuan-sheng/<name>/agent4/patch-candidate.json \
  .yuan-sheng/<name>/agent4/patch-regression-result.json \
  .yuan-sheng/<name>/agent5/verified-patch-package.json
```

校验交接包：

```bash
node tools/ysclaw-agent4-tools.js validate \
  verified-patch-package \
  .yuan-sheng/<name>/agent5/verified-patch-package.json
```

同步 Agent5 补丁 sidecar，并记录 `.comet.yaml` 字段：

```bash
mkdir -p .yuan-sheng/<name>/agent5 .yuan-sheng/<name>/reports
cp .yuan-sheng/<name>/agent4/patch.diff .yuan-sheng/<name>/agent5/patch.diff
bash "$COMET_STATE" set <name> agent5_patch .yuan-sheng/<name>/agent5/patch.diff
bash "$COMET_STATE" set <name> agent5_package .yuan-sheng/<name>/agent5/verified-patch-package.json
```

如果上游对象标识不一致、嵌入证据非法或结构约束失败，停止归档并回到 `/comet-build` 或 `/comet-verify` 修复。

### 2. 生成开发总结报告

开发总结报告必须落盘到 `.yuan-sheng/<name>/reports/development-summary.md`。报告必须至少包含这些一级或二级标题：

- `开发总结报告`
- `需求概述`
- `实现变更`
- `产物路径`
- `验证结果`
- `风险与后续`

报告内容应引用本次 change 的 RootCauseBlueprint、PatchPlan、PatchCandidate、PatchRegressionResult、Agent5 patch、VerifiedPatchPackage 和测试报告路径。生成后记录到状态文件：

```bash
bash "$COMET_STATE" set <name> development_summary .yuan-sheng/<name>/reports/development-summary.md
```

### 3. 执行归档

运行归档脚本，自动完成以下全部步骤：

```bash
bash "$COMET_ARCHIVE" "<change-name>"
```

脚本自动执行：
1. 入口状态验证（phase=archive, verify_result=pass, archived=false）
2. `.yuan-sheng/` 中测试报告、OpenCode 补丁审核报告、开发总结、Agent5 patch 和 VerifiedPatchPackage 存在且路径合规
3. Delta spec 同步到主 spec
4. Design doc 前置元数据标注（archived-with, status）
5. Plan 前置元数据标注（archived-with）
6. 移动 change 到归档目录
7. 通过归档目录 `.comet.yaml` 标记 `archived: true`

如脚本返回非零退出码，报告错误并停止。
如脚本返回零退出码，归档完成。
脚本摘要中的 `X/Y steps succeeded` 以真实执行步骤计数，不会因 delta spec 同步或文档标注重复累计。

当待同步的 delta spec 与已有主 spec 不一致时，脚本会在覆盖前打印 unified diff 预览，帮助确认归档同步内容。

如需预览而不实际执行，使用 `--dry-run` 参数。

### 4. 生命周期闭环

Spec 生命周期在此完成：
```
RootCauseBlueprint → PatchPlan → PatchCandidate → PatchRegressionResult → VerifiedPatchPackage → Agent5 handoff
brainstorming → delta spec → 实施 → 验证 → 主 spec 覆盖 → design doc 标注 → 归档
```

## 退出条件

- 归档脚本执行成功（退出码 0）
- `.yuan-sheng/<name>/agent5/patch.diff` 已生成，可交给 Agent5
- `.yuan-sheng/<name>/agent5/verified-patch-package.json` 已生成并通过结构约束校验，可交给 Agent5
- `.yuan-sheng/<name>/reviews/opencode-patch-review.md` 和 `.yuan-sheng/<name>/reviews/opencode-patch-review.json` 已生成并通过归档门禁
- `.yuan-sheng/<name>/reports/test-report.md` 和 `.yuan-sheng/<name>/reports/development-summary.md` 已生成
- 归档目录 `openspec/changes/archive/YYYY-MM-DD-<change-name>/` 存在
- 归档后的 `.comet.yaml` 中 `archived: true`

归档脚本会把 `openspec/changes/<name>/` 移动到 `openspec/changes/archive/YYYY-MM-DD-<name>/`。归档成功后**不要再对原 change 名运行** `bash "$COMET_GUARD" <change-name> archive`，因为原活跃目录已经不存在。归档完整性以脚本退出码和归档目录状态为准。

## 完成

Comet 流程全部完成。如需开始新工作，调用 `/comet` 或 `/comet-open`。
