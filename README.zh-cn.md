<p align="right">
  <a href="README.md">English</a> ·
  <a href="README.zh-cn.md"><strong>简体中文</strong></a>
</p>

# ForgeKit

ForgeKit 是一个面向 Agent 编程环境的开源软件开发工作流层。

它会把仓库中尚未解决的工作转成文件化、可验证的开发流水线：

```text
Issue -> WorkItem -> Spec -> PatchPlan -> PatchCandidate -> Regression Evidence -> Review -> Archive
```

ForgeKit 构建在原 `oh-my-openagent` 代码库之上。底层仍复用 OpenCode 插件适配器、共享工具、hooks、skills、MCP 集成、LSP 支持和兼容资源；但新的产品表面正在转向 ForgeKit：issue 发现、规格化、补丁计划、实现、验证、审查和归档。

> 状态：主动重构中。ForgeKit 默认关闭，需要显式启用。迁移完成前，兼容路径会被有意保留。

## 快速开始

1. 安装当前包：

```bash
bunx oh-my-openagent install
```

2. 在 `.opencode/oh-my-openagent.jsonc` 中启用 ForgeKit：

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

3. 重启 OpenCode，让 ForgeKit 命令、skills 和受保护的 patch-builder agent 完成注册。

4. 从仓库探索开始：

```text
/issue-scout
扫描当前仓库中未解决的 issues、TODO/FIXME 注释和 maintainer notes，并创建 ForgeKit handoff bundles。
```

5. 继续处理一个有边界的变更：

```text
/forgekit
选取优先级最高的 IssueScout bundle，并按 spec、plan、patch、verification、review、archive 的流程推进。
```

对于聚焦的工作，可以用 `/hotfix` 处理 bug fix，或用 `/tweak` 处理小型 docs/config/prompt 修改。

## ForgeKit 增加了什么

ForgeKit 不只是另一组 prompts。它为开发 agents 提供了带明确产物和阶段门禁的维护流程。

- **IssueScout**：从 issues、本地导出、TODO/FIXME 注释和未来的 CI 信号中收集未解决工作。
- **SpecPlanner**：把模糊请求转成有边界的规格和实施计划。
- **PatchBuilder**：只在计划存在且合同满足后才实现。
- **Verifier**：在工作被视为完成前记录测试和回归证据。
- **Reviewer**：检查补丁质量、证据和集成风险。
- **Archivist**：同步最终产物并关闭变更生命周期。

目标很直接：让 AI 开发 agents 更像有纪律的开源维护者。

## 工作流

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#eff6ff","primaryBorderColor":"#2563eb","primaryTextColor":"#111827","lineColor":"#2563eb","fontFamily":"Helvetica Neue, Arial, sans-serif"}}}%%
flowchart LR
  classDef signal fill:#fff7ed,stroke:#f97316,color:#111827,stroke-width:1.5px
  classDef scout fill:#eff6ff,stroke:#2563eb,color:#111827,stroke-width:1.5px
  classDef plan fill:#f5f3ff,stroke:#7c3aed,color:#111827,stroke-width:1.5px
  classDef patch fill:#f0fdf4,stroke:#16a34a,color:#111827,stroke-width:1.5px
  classDef verify fill:#fef2f2,stroke:#dc2626,color:#111827,stroke-width:1.5px
  classDef archive fill:#f8fafc,stroke:#64748b,color:#111827,stroke-width:1.5px

  A["Maintainer Request<br/><small>issue, bug, CI, TODO</small>"]:::signal

  subgraph Discover["Discover"]
    B["IssueScout<br/><small>collect and normalize</small>"]:::scout
    C["WorkItem Bundle<br/><small>.forgekit/work</small>"]:::scout
  end

  subgraph Plan["Plan"]
    D["SpecPlanner<br/><small>scope and design</small>"]:::plan
    E["PatchPlan<br/><small>confirmed contract</small>"]:::plan
  end

  subgraph Build["Build"]
    F["PatchBuilder<br/><small>smallest safe diff</small>"]:::patch
    G["PatchCandidate<br/><small>diff + metadata</small>"]:::patch
  end

  subgraph Prove["Prove"]
    H["Verifier<br/><small>run checks</small>"]:::verify
    I["Regression Evidence<br/><small>fresh proof</small>"]:::verify
    J["Reviewer<br/><small>risk and quality gate</small>"]:::verify
  end

  K["Archivist<br/><small>sync final state</small>"]:::archive
  L["Archived Change<br/><small>closed lifecycle</small>"]:::archive

  A --> B --> C --> D --> E --> F --> G --> H --> I --> J --> K --> L
```

ForgeKit 把文件视为事实来源。聊天记录可以解释决策，但持久化产物才驱动工作流。

## 使用指南

### 1. 发现工作

当你希望 ForgeKit 在实现前先检查未解决工作时，使用 `/issue-scout`。

适合的输入包括：

- 粘贴的 issue 或 bug report。
- JSON 或 JSONL 格式的本地 issue 导出。
- 仓库中的 TODO/FIXME 注释。
- maintainer 对预期行为的说明。
- 失败命令输出或 CI 片段。

示例：

```text
/issue-scout
扫描本地 TODO/FIXME 注释，并为可执行事项创建 handoff bundles。
```

预期输出：

```text
.forgekit/work/
  manifest.json
  <issue-id>/
    brief.md
    context.md
    subtasks.jsonl
    routing.md
    evidence/issue.json
```

### 2. 选择 WorkItem

打开 `.forgekit/work/manifest.json` 并选择一个 bundle。`actionable` bundle 可以进入复现和补丁计划。`needs-clarification` bundle 应留给 IssueScout 或 maintainer，直到预期行为、复现输入和证据足够明确。

### 3. 编辑前先计划

使用 `/spec-plan` 或 `/forgekit` 将选中的 bundle 转成有边界的计划。

```text
/spec-plan
使用 .forgekit/work/<issue-id>/ 作为输入。产出 spec 和 PatchPlan。在计划确认前不要实现。
```

### 4. 构建补丁

只有在计划确认后才使用 `/patch-build`。

```text
/patch-build
按已确认的 PatchPlan 实现最小范围 diff，并保留文件化产物。
```

### 5. 验证和审查

在把变更视为完成前先验证。

```text
/patch-verify
运行定向回归检查，记录证据，并更新 ForgeKit artifacts。
```

然后运行审查：

```text
/patch-review
审查补丁、证据、风险和归档准备状态。
```

### 6. 归档

只有当补丁具备实现证据、回归证据和审查通过结果后，才使用 `/change-archive`。

```text
/change-archive
归档已验证的变更，并同步最终工作流状态。
```

## 命令

启用 ForgeKit 后，面向用户的命令集以 ForgeKit 为主：

| 命令 | 用途 |
| --- | --- |
| `/forgekit` | 启动结构化 ForgeKit patch 工作流。 |
| `/issue-scout` | 收集仓库中未解决工作并创建 handoff bundles。 |
| `/spec-plan` | 实现前产出设计/spec artifacts。 |
| `/patch-build` | 按已确认计划构建补丁。 |
| `/patch-verify` | 验证实现产物和测试证据。 |
| `/patch-review` | 归档前运行独立补丁审查。 |
| `/change-archive` | 归档已批准且已验证的变更。 |
| `/hotfix` | 用较轻计划路径处理聚焦 bug fix。 |
| `/tweak` | 处理 docs、prompts、config 或局部小改动。 |

来自旧 Agent4/Comet 表面的兼容命令仍会在必要时可用。新工作流应优先使用上面的 ForgeKit 命令。

## IssueScout

IssueScout 是面向开源维护的探索 agent 层。它发现未解决工作，并将其转成后续开发任务。

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryBorderColor":"#d1d5db","primaryTextColor":"#111827","lineColor":"#2563eb","fontFamily":"Helvetica Neue, Arial, sans-serif"}}}%%
flowchart TB
  classDef input fill:#fff7ed,stroke:#f97316,color:#111827,stroke-width:1.5px
  classDef normalize fill:#eff6ff,stroke:#2563eb,color:#111827,stroke-width:1.5px
  classDef decision fill:#f8fafc,stroke:#64748b,color:#111827,stroke-width:1.5px
  classDef action fill:#f0fdf4,stroke:#16a34a,color:#111827,stroke-width:1.5px
  classDef clarify fill:#fef2f2,stroke:#dc2626,color:#111827,stroke-width:1.5px
  classDef output fill:#f5f3ff,stroke:#7c3aed,color:#111827,stroke-width:1.5px

  subgraph Sources["Issue Sources"]
    A["Inline Issue<br/><small>tool or prompt input</small>"]:::input
    B["JSON Export<br/><small>GitHub-style array</small>"]:::input
    C["JSONL Stream<br/><small>one issue per line</small>"]:::input
    D["Repo TODO/FIXME<br/><small>file + line evidence</small>"]:::input
  end

  E["Normalize WorkItem<br/><small>id, source, labels, state</small>"]:::normalize
  F{"Enough evidence?"}:::decision

  G["Actionable Route<br/><small>Reproducer -> PatchBuilder -> Verifier -> Reviewer</small>"]:::action
  H["Clarification Route<br/><small>expected behavior, reproduction, proof</small>"]:::clarify

  I["Issue Bundle<br/><small>brief, context, routing, subtasks</small>"]:::output
  J["Run Manifest<br/><small>.forgekit/work/manifest.json</small>"]:::output

  A --> E
  B --> E
  C --> E
  D --> E
  E --> F
  F -->|"yes"| G --> I
  F -->|"no"| H --> I
  I --> J
```

当前输入：

- 调用方或工具提供的 inline issue objects。
- 本地 JSON issue arrays。
- 本地 JSONL issue streams。
- 带文件和行号证据的仓库 `TODO` / `FIXME` 注释。

当前输出：

```text
.forgekit/work/
  manifest.json
  <issue-id>/
    brief.md
    context.md
    subtasks.jsonl
    routing.md
    evidence/issue.json
```

背后的核心包是 `@oh-my-opencode/forgekit-core`，当前位于 `packages/forgekit-core`。它暴露了 harness-neutral 的 primitives：

- `repo_profile`
- `issue_source_load`
- `todo_source_scan`
- `issue_collect`
- `issue_cluster`
- `task_bundle_create`
- `issue_scout_run`

可执行工作会路由到 `Reproducer`、`PatchBuilder`、`Verifier` 和 `Reviewer`。模糊工作会被标记为 `needs-clarification`，并附带具体问题，而不是被猜测性实现。

## 启用 ForgeKit

ForgeKit 默认关闭。在 `.opencode/oh-my-openagent.jsonc` 或用户配置中添加：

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

修改配置后重启 OpenCode。命令、skills 和 agents 会在插件启动时注册。

## 安装

发布包和 CLI 仍处于 `oh-my-openagent` / `oh-my-opencode` 过渡期。在 ForgeKit 成为主要产品表面期间，请继续使用现有安装器。

```bash
bunx oh-my-openagent install
```

原包名也仍然支持：

```bash
bunx oh-my-opencode install
```

Codex Light edition 的安装器仍为：

```bash
npx lazycodex-ai install
```

ForgeKit 当前主要面向 OpenCode adapter surface。Codex Light package 仍是用于 portable components 的独立兼容/分发路径。

## 架构

ForgeKit 分层建立在现有 runtime 之上，而不是一次性替换全部实现。

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryBorderColor":"#d1d5db","primaryTextColor":"#111827","lineColor":"#2563eb","fontFamily":"Helvetica Neue, Arial, sans-serif"}}}%%
flowchart TB
  classDef core fill:#eff6ff,stroke:#2563eb,color:#111827,stroke-width:1.5px
  classDef adapter fill:#f5f3ff,stroke:#7c3aed,color:#111827,stroke-width:1.5px
  classDef runtime fill:#f0fdf4,stroke:#16a34a,color:#111827,stroke-width:1.5px
  classDef compat fill:#fff7ed,stroke:#f97316,color:#111827,stroke-width:1.5px
  classDef boundary fill:#f8fafc,stroke:#64748b,color:#111827,stroke-dasharray:5 5

  subgraph Core["Harness-Neutral Core"]
    A["forgekit-core<br/><small>WorkItem, bundles, manifests</small>"]:::core
  end

  subgraph Adapter["OpenCode Adapter Surface"]
    B["forgekit-triage<br/><small>IssueScout runner</small>"]:::adapter
    C["forgekit-workflow<br/><small>commands, config, bootstrap</small>"]:::adapter
    D["schema facade<br/><small>forgekit config</small>"]:::adapter
    E["commands/prompts<br/><small>ForgeKit UX</small>"]:::adapter
  end

  subgraph Runtime["Existing Runtime Primitives"]
    F["Hooks"]:::runtime
    G["Skills"]:::runtime
    H["Tools"]:::runtime
    I["MCP / LSP"]:::runtime
    J["Safety Guards"]:::runtime
  end

  subgraph Compatibility["Compatibility Boundary"]
    K["compat facade<br/><small>isolated imports</small>"]:::boundary
    L["legacy resources<br/><small>Agent4 / Comet</small>"]:::compat
    M["legacy storage<br/><small>.yuan-sheng / .comet.yaml</small>"]:::compat
  end

  A --> B
  A --> C
  B --> E
  C --> D
  C --> E
  C --> F
  C --> G
  C --> H
  C --> I
  C --> J
  C --> K
  K -.-> L
  K -.-> M
```

关键边界是有意设计的：ForgeKit 代码应使用 ForgeKit-facing modules。旧名称应隔离在兼容模块中，除非为了支持 legacy config key、command、state file 或 resource path。

## 常见流程

### 从仓库 TODO 到补丁

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#eff6ff","primaryBorderColor":"#2563eb","actorBorder":"#2563eb","actorBkg":"#eff6ff","activationBkgColor":"#f0fdf4","activationBorderColor":"#16a34a","sequenceNumberColor":"#64748b","fontFamily":"Helvetica Neue, Arial, sans-serif"}}}%%
sequenceDiagram
  autonumber
  participant M as Maintainer
  participant S as IssueScout
  participant P as SpecPlanner
  participant B as PatchBuilder
  participant V as Verifier
  participant R as Reviewer

  rect rgb(239, 246, 255)
    M->>S: /issue-scout scan TODO/FIXME
    S->>S: Normalize comments into WorkItems
    S-->>M: Write manifest and handoff bundles
  end

  rect rgb(245, 243, 255)
    M->>P: /spec-plan selected bundle
    P-->>M: PatchPlan for confirmation
  end

  rect rgb(240, 253, 244)
    M->>B: /patch-build confirmed plan
    B-->>V: PatchCandidate and diff
  end

  rect rgb(254, 242, 242)
    V-->>R: Regression evidence
    R-->>M: Review result and archive readiness
  end
```

### Hotfix 路径

当 bug 已经具体明确、不需要大范围探索时使用。

```text
/hotfix
复现报告的失败，创建小型 PatchPlan，实现修复，验证并准备审查证据。
```

### Tweak 路径

用于 docs、prompt、config 或命名等小型修改。

```text
/tweak
完成请求的局部修改，运行最小相关检查，并记录结果。
```

### 完整 Maintainer 路径

当请求较宽、较模糊或由 issue 驱动时使用。

```text
/issue-scout -> /spec-plan -> /patch-build -> /patch-verify -> /patch-review -> /change-archive
```

## 文件化协议

ForgeKit 将逻辑 artifact chain 命名为：

- `RootCauseBlueprint`
- `PatchPlan`
- `PatchCandidate`
- `PatchRegressionResult`
- `VerifiedPatchPackage`

兼容迁移期间，artifact storage 仍使用现有路径：

```text
.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
.yuan-sheng/<change-name>/agent4/patch-plan.json
.yuan-sheng/<change-name>/agent4/patch.diff
.yuan-sheng/<change-name>/agent4/patch-candidate.json
.yuan-sheng/<change-name>/agent4/patch-regression-result.json
.yuan-sheng/<change-name>/agent5/verified-patch-package.json
```

ForgeKit 也会从兼容状态文件读取当前 change state：

```text
openspec/changes/<change-name>/.comet.yaml
```

这些名称是 compatibility storage facts，不是 ForgeKit 产品词汇。

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryBorderColor":"#d1d5db","primaryTextColor":"#111827","lineColor":"#2563eb","fontFamily":"Helvetica Neue, Arial, sans-serif"}}}%%
flowchart TB
  classDef artifact fill:#eff6ff,stroke:#2563eb,color:#111827,stroke-width:1.5px
  classDef evidence fill:#f0fdf4,stroke:#16a34a,color:#111827,stroke-width:1.5px
  classDef storage fill:#fff7ed,stroke:#f97316,color:#111827,stroke-width:1.5px
  classDef state fill:#f8fafc,stroke:#64748b,color:#111827,stroke-dasharray:5 5

  subgraph Logical["ForgeKit Logical Chain"]
    A["RootCauseBlueprint<br/><small>problem and evidence</small>"]:::artifact
    B["PatchPlan<br/><small>confirmed implementation contract</small>"]:::artifact
    C["PatchCandidate<br/><small>diff and metadata</small>"]:::artifact
    D["PatchRegressionResult<br/><small>fresh verification</small>"]:::evidence
    E["VerifiedPatchPackage<br/><small>review-ready handoff</small>"]:::evidence
  end

  subgraph Storage["Current Compatibility Storage"]
    F["agent3<br/><small>root-cause-blueprint.json</small>"]:::storage
    G["agent4<br/><small>plan, diff, candidate, regression</small>"]:::storage
    H["agent5<br/><small>verified package</small>"]:::storage
    I[".comet.yaml<br/><small>active change state</small>"]:::state
  end

  A --> B --> C --> D --> E
  A -.-> F
  B -.-> G
  C -.-> G
  D -.-> G
  E -.-> H
  I -.-> A
  I -.-> B
  I -.-> D
  I -.-> E
```

## 失败关闭规则

ForgeKit 应该停止，而不是编造缺失的工作流状态。

以下情况会失败关闭：

- `RootCauseBlueprint` 缺失或无效。
- blueprint 仍指向 `.yuan-sheng/inbox/`，而不是 change-scoped path。
- `PatchPlan` 在实现前尚未确认。
- `PatchCandidate` 没有真实 `git diff` 支撑。
- 回归证据缺失或过期。
- verified package 包含不匹配的 upstream object IDs。
- 回归命令不安全。
- patch-builder 权限被放宽，超过受保护默认值。

## 与 oh-my-openagent 的关系

ForgeKit 是从原 oh-my-openagent 系统中拆出的新工作流层。

原 runtime 中仍然有价值的部分：

- OpenCode plugin lifecycle integration。
- Command 和 skill loading。
- Hook composition 和 safety guards。
- LSP 和 MCP integrations。
- Background execution support。
- Rules injection 和 comment checking。
- 对现有 config、commands、skills 和 state files 的兼容。

ForgeKit 改变的部分：

- 主词汇从 Agent4/Comet/Sisyphus 风格名称转向开源维护角色。
- 主流程从 issues 和 repository signals 开始，而不是 generic agent activation。
- Durable artifacts 和 validation gates 成为产品中心。
- Compatibility assets 被隔离在 ForgeKit-facing facades 后面。

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffffff","primaryBorderColor":"#d1d5db","primaryTextColor":"#111827","lineColor":"#2563eb","fontFamily":"Helvetica Neue, Arial, sans-serif"}}}%%
flowchart LR
  classDef legacy fill:#fff7ed,stroke:#f97316,color:#111827,stroke-width:1.5px
  classDef boundary fill:#f8fafc,stroke:#64748b,color:#111827,stroke-dasharray:5 5
  classDef facade fill:#eff6ff,stroke:#2563eb,color:#111827,stroke-width:1.5px
  classDef surface fill:#f0fdf4,stroke:#16a34a,color:#111827,stroke-width:1.5px

  subgraph Legacy["Legacy Runtime Capabilities"]
    A1["Agent4 / Comet assets"]:::legacy
    A2["legacy commands"]:::legacy
    A3["existing hooks and tools"]:::legacy
  end

  B["Compatibility Boundary<br/><small>old names stop here</small>"]:::boundary

  subgraph Facades["ForgeKit Facades"]
    C1["config facade"]:::facade
    C2["resource facade"]:::facade
    C3["protocol facade"]:::facade
  end

  subgraph Surface["ForgeKit User Surface"]
    D1["IssueScout"]:::surface
    D2["PatchBuilder"]:::surface
    D3["Verifier / Reviewer"]:::surface
  end

  A1 --> B
  A2 --> B
  A3 --> B
  B --> C1
  B --> C2
  B --> C3
  C1 --> D1
  C2 --> D2
  C3 --> D3
```

## 开发

本仓库主 TypeScript workspace 使用 Bun。

常用检查：

```bash
bun test packages/forgekit-core/src/triage.test.ts \
  packages/omo-opencode/src/features/forgekit-triage/tool-runner.test.ts \
  packages/omo-opencode/src/features/forgekit-triage/resources.test.ts

bun run --cwd packages/forgekit-core typecheck
bun run --cwd packages/omo-opencode typecheck
```

更完整的 workspace 检查可能会构建 Codex/OpenCode 分发资产：

```bash
bun run typecheck
bun test
```

涉及 OpenCode 连接面的修改还必须通过仓库 QA 脚本验证，并将 evidence 记录到 `.omo/evidence/`。

## 文档

- [ForgeKit Guide](docs/guide/forgekit.md)
- [ForgeKit Troubleshooting](docs/troubleshooting/forgekit.md)
- [Workflow Design](forge-kit/docs/forgekit-workflow-design.md)
- [Implementation Plan](forge-kit/docs/forgekit-implementation-plan.md)
- [Roadmap](ROADMAP.md)

## 当前限制

ForgeKit 仍在迁移中。当前实现包含 IssueScout core、ForgeKit workflow facade、兼容配置、prompt resources 和 guarded patch-builder surface。后续产品工作包括：

- GitHub issue ingestion。
- CI failure normalization。
- IssueScout dry-run/read-only mode。
- 更丰富的 subtask 字段，如 `scope`、`acceptance` 和 `suggestedCommands`。
- 当 ForgeKit 命名完全替换过渡期 package surface 后，清理 release packaging。

## 许可证

本项目当前保留原代码库的 license 和 package metadata。见 [LICENSE.md](LICENSE.md)。
