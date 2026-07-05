---
name: ysclaw-root-cause-blueprint-reader
description: 在 Agent4 规划前读取或校验 Agent3 RootCauseBlueprint 时使用。
---

# RootCauseBlueprint 读取器

在补丁规划前使用此 skill。

## 输入

- `RootCauseBlueprint` JSON 对象或文件路径。
- `.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json` 是 build 之后的 canonical 输入路径。
- `.yuan-sheng/inbox/root-cause-blueprint.json` 是 `<change-name>` 尚未确定前 Agent3 可使用的一次性预投递路径；它只在 `/comet-build` 的归一化步骤被读取，成功后会被移动到 canonical 路径。
- 结构约束：`schemas/root-cause-blueprint.schema.json`。

## 流程

1. 在 `/comet-build` 中先 canonical 化蓝图。来源优先级为 canonical 路径、显式路径、`inbox`：

   ```bash
   bash "$COMET_STATE" canonicalize-blueprint <change-name> [source-path]
   ```

   该命令会在写入前校验 `RootCauseBlueprint` schema。canonical 路径已存在时优先使用，不得用 `inbox` 覆盖；只有用户明确确认替换时，才允许带显式来源使用 `--force`。

2. 校验 JSON：

   ```bash
   node tools/ysclaw-agent4-tools.js validate root-cause-blueprint .yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
   ```

3. 如果输入来自其他路径，先复制或移动到 `.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json`，并让 `.comet.yaml root_cause_blueprint` 指向该 canonical 路径，再继续处理。不得把 `.comet.yaml root_cause_blueprint` 设为 `.yuan-sheng/inbox/root-cause-blueprint.json`。

4. 提取：
   - `blueprintId`
   - 问题摘要和证据
   - 根因摘要
   - 候选文件
   - 风险等级和保持不变的约束
   - 必需测试和 Agent1 回归命令

5. 如果根因蓝图缺少候选文件、根因证据或验证要求，则拒绝处理或要求补充说明。

## 输出

提供简洁的归一化解读：

```json
{
  "blueprintId": "bp-example",
  "candidateFiles": ["src/example.c"],
  "rootCauseSummary": "热点路径中重复执行循环不变量工作。",
  "riskLevel": "medium",
  "requiredTests": ["case-1"],
  "regressionCommand": "agent1 patch_regression --case case-1"
}
```
