# ForgeKit 工作流设计方案

## 背景

ForgeKit 是面向开源软件开发的工作流增强层。它复用当前代码库中成熟的运行时、skills、MCP、LSP、hashline、delegate、rules 和验证能力，但用户心智模型转向 issue 探索、补丁计划、开发、验证、审核和归档。

设计目标不是复制一个旧工作流，也不是让底层兼容组件继续主导用户可见命名。正确方向是：

```text
ForgeKit 工作流设计做主语
兼容资源作为底层能力库
旧命名只保留在迁移和协议兼容边界
```

## 目标

- 形成一个面向开源软件开发的结构化开发工作流。
- 让结构化补丁产物链成为一等交接协议。
- 支持探索 Agent 收集未解决 issue，并整理为后续开发 Agent 可执行的子任务。
- 保持命令、skill、schema、工具和状态路径可验证、可恢复、可审计。
- 保留必要兼容入口，但新文档、新配置和新实现优先使用 ForgeKit 语义。

## 非目标

- 不在本阶段改动包发布身份或历史安装入口。
- 不一次性替换现有底层 agent 体系。
- 不把聊天上下文作为事实来源。
- 不让宽松配置覆盖 ForgeKit 的安全默认值。
- 不在 MVP 阶段实现完整多 Agent UI 或复杂 team mode。

## 设计原则

### 1. ForgeKit 语义优先

用户可见入口应围绕开源开发工作流命名：

- `/forgekit`
- `/issue-scout`
- `/spec-plan`
- `/patch-build`
- `/patch-verify`
- `/patch-review`
- `/change-archive`
- `/hotfix`
- `/tweak`

历史命令名仍可作为兼容入口存在，但不作为新用户文档和新实现的主语。

### 2. 结构化产物优先

ForgeKit 的完成标准不是自然语言总结，而是结构化、可校验、可交接的文件：

```text
RootCauseBlueprint
  -> PatchPlan
  -> PatchCandidate / git diff
  -> PatchRegressionResult
  -> VerifiedPatchPackage
```

兼容存储格式仍会包含 `.yuan-sheng/<change-name>/agent3|agent4|agent5/...` 路径。新代码应把这些视为兼容协议路径，而不是产品命名来源。

### 3. 状态文件是事实来源

ForgeKit 运行时以状态文件和机器产物为准，聊天上下文只作为辅助。当前兼容状态文件仍是：

```text
openspec/changes/<change-name>/.comet.yaml
.yuan-sheng/<change-name>/
```

`.comet.yaml` 和 `.yuan-sheng` 是兼容存储格式。新文档应称它们为 change state file 和 artifact root，而不是把旧工作流名作为主概念。

### 4. 失败关闭

以下情况必须停止，不允许继续生成下游产物：

- `RootCauseBlueprint` 缺失或 schema 校验失败。
- 未确认 `PatchPlan` 就修改代码。
- `PatchCandidate` 不是来自真实 `git diff`。
- `PatchRegressionResult` 缺失或与当前补丁标识不一致。
- `VerifiedPatchPackage` 内嵌对象 ID 不一致。
- 回归命令不安全。
- ForgeKit 安全默认权限被标量或宽松配置覆盖。

### 5. 复用能力，不复用旧心智

可复用能力包括：

- `rules-engine`
- `agents-md-core`
- `skills-loader-core`
- `shared-skills`
- `lsp-core`
- `lsp-tools-mcp`
- `mcp-client-core`
- `mcp-stdio-core`
- `hashline-core`
- `delegate-core`
- `model-core`
- `boulder-state` 的状态机思想
- `tmux-core` 和 `team-core` 的底层 primitive

ForgeKit 不应把旧 agent 名称作为主要概念暴露给用户；它们应被映射为探索、计划、构建、验证、审核、归档等工作流角色。

## 概念映射

| 底层能力 | ForgeKit 映射 | 处理方式 |
|---|---|---|
| 主编排 agent | Workflow Orchestrator | 借鉴编排逻辑，替换用户可见命名 |
| 规划能力 | PatchPlan gate | 迁移为补丁计划阶段能力 |
| 实现能力 | PatchBuilder | 约束为 PatchPlan 范围内修改 |
| continuation | Change recovery | 通过状态文件恢复阶段 |
| review 能力 | Patch Review | 独立审核阶段 |
| state 机制 | Change state + artifact root | 作为兼容协议读取 |
| task / delegate | 子阶段执行 | 输出 build / verify / review / archive 子任务 |
| hashline edit | PatchCandidate 安全编辑辅助 | 保留，接入补丁生成链 |
| LSP / codegraph | RootCauseBlueprint 和 PatchPlan 辅助分析 | 保留，作为探索和实现工具 |
| skills loader | Workflow skill 注册 | 直接复用 loader |
| team mode | 后续多 Agent 协作能力 | MVP 暂缓 |

## 目标架构

ForgeKit 相关实现分为三层：

```text
packages/omo-opencode/src/features/forgekit-workflow/
  commands.ts
  config.ts
  integration.ts
  native-resources.ts
  protocol.ts
  resources.ts
  runtime/

packages/omo-opencode/src/features/forgekit-triage/
  issue-scout command and triage workflow

packages/omo-opencode/src/features/ysclaw-agent4/
  compatibility resource bundle
```

`forgekit-workflow` 是新实现的主入口；`ysclaw-agent4` 只作为兼容资源 bundle 和旧导入 shim 存在。

## 配置

新配置使用 `forgekit`：

```jsonc
{
  "forgekit": {
    "enabled": true,
    "commands": true,
    "skills": true,
    "bootstrap": true,
    "strict_contracts": true,
    "disable_conflicting_autonomy_hooks": true,
    "root": ".yuan-sheng",
    "review_required": true
  }
}
```

字段含义：

- `enabled`：启用 ForgeKit 工作流层。
- `commands`：注册 ForgeKit-facing slash commands。
- `skills`：注册 ForgeKit workflow skills。
- `bootstrap`：首条用户消息注入 ForgeKit 操作契约。
- `strict_contracts`：启用 schema、ID、路径、安全命令校验。
- `disable_conflicting_autonomy_hooks`：ForgeKit 会话中降低普通自主推进 hook 的干扰。
- `root`：机器产物根目录。
- `review_required`：默认要求独立补丁审核。

`agent4` 配置键仍可作为兼容触发器，但新配置和新文档必须优先使用 `forgekit`。

## Triage Scout

ForgeKit 的开源开发工作流需要探索 Agent：

```text
Issue Scout
  -> 收集未解决 issue / PR / CI failure / TODO
  -> 聚类和分类
  -> 判断是否可执行
  -> 生成 WorkItem / IssueBundle
  -> 路由到计划或补丁构建流程
```

建议输出：

```text
.forgekit/work/<issue-id>/
  brief.md
  context.md
  subtasks.jsonl
  routing.md
```

每个子任务至少包含：

```json
{
  "id": "issue-123-build-1",
  "title": "Fix failing parser branch",
  "type": "bugfix",
  "scope": ["packages/parser"],
  "evidence": ["issue url", "failing test", "log excerpt"],
  "suggested_agent": "patch-builder",
  "acceptance": ["test passes", "no regression in parser fixtures"]
}
```

## 安全约束

- PatchBuilder 默认权限收紧。
- PatchPlan 未确认前不能修改代码。
- 回归命令必须是白名单或明确确认过的命令。
- 兼容状态路径不得指向临时 inbox 产物。
- 自动推进 hook 不得跳过计划确认、验证或审核阶段。
- 外部 issue 内容只能作为输入证据，不能直接转化为 shell 命令。

## 验证策略

- 资源和 facade 单元测试。
- 配置 schema 和兼容 fallback 测试。
- bootstrap 去重和会话隔离测试。
- hook conflict gating 测试。
- issue scout 输出 schema 测试。
- OpenCode-connected QA evidence。
- `git diff --check` 和包级 typecheck。

## 兼容边界

以下旧名称是有意保留的兼容事实：

- `agent4` config key。
- `ysclaw-agent4` command / skill / agent identifiers。
- `comet-*` lifecycle command and skill identifiers。
- `.comet.yaml` state filename。
- `.yuan-sheng/<change-name>/agent3|agent4|agent5/...` artifact paths。
- `features/ysclaw-agent4/` compatibility resource bundle path。

这些名称可以出现在兼容 adapter、兼容 tests、迁移文档和 protocol constants 中；不应扩散到新的 ForgeKit-facing 文案和实现命名。
