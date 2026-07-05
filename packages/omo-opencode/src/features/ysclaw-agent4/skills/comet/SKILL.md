---
name: comet
description: "Comet — Agent4 核心研发工作流。推荐由 /ysclaw-agent4 委托启动，也可用 /comet 兼容入口直接启动，自动检测阶段并分发到子命令。六阶段：开启 → 深度设计 → 计划与构建 → 验证与收尾 → 独立审核 → 归档。"
---

# Comet — Agent4 核心研发工作流

OpenSpec 与 Superpowers 如双星系统围绕同一目标运转。

```
OpenSpec 负责 WHAT  — 大纲、提案、spec 生命周期、归档
Superpowers 负责 HOW — 技术设计、计划、执行、收尾
```

OpenSpec CLI 和 OpenSpec skills 随 `opencode-agent4` 一起安装。插件会把本包的 `node_modules/.bin` 注入 OpenCode shell PATH；如本地源码路径安装后找不到 `openspec`，在插件仓库运行 `npm install` 并重启 OpenCode。

**核心原则：brainstorming 必不可跳过。每次变更都必须经过深度设计（hotfix 和 tweak preset 除外）。**

在 `opencode-agent4` 中，`/ysclaw-agent4` 是推荐的 Agent4 主入口，委托本 `comet` skill 编排完整研发生命周期；`/comet` 保留为兼容入口，不是旁路流程。它们在对应阶段约束结构化产物链：

```text
RootCauseBlueprint
  -> PatchPlan
  -> PatchCandidate
  -> PatchRegressionResult
  -> VerifiedPatchPackage
```

`/ysclaw-patch-plan` 和 `/ysclaw-build-patch` 是这个生命周期中的产物能力节点。单独调用只用于调试某个产物能力，不能替代 `/ysclaw-agent4` 完成生产路径闭环。

---

## 决策核心（Decision Core）

agent 做决策只需读本节，参考附录按需查阅。

### 阶段自动检测

**Step 0: 活跃 Change 发现与意图判定**

1. 先做 Preset 检测；命中 hotfix/tweak 时直接调用对应 preset skill，不进入普通 open 分支
2. 未命中 preset 时，运行 `openspec list --json` 获取所有活跃 change

**Preset 检测优先级最高**：
- 用户明确描述为 bug fix / 热修复 + 满足 hotfix 条件 → 直接 `/comet-hotfix`
- 用户明确描述为文案/配置/文档/prompt 小调整 + 满足 tweak 条件 → 直接 `/comet-tweak`
- 未命中 preset → 按下表处理

| 活跃 change | 用户输入 | 行为 |
|-------------|---------|------|
| 无 | 非 preset 输入 | → 调用 `/comet-open` |
| 恰好 1 个 | `/ysclaw-agent4 <描述>` 或 `/comet <描述>` | → **询问**：继续该变更 or 创建新变更 |
| 多个 | `/ysclaw-agent4 <描述>` 或 `/comet <描述>` | → **询问**：继续现有变更 or 创建新变更；若选继续 → 列出清单让用户选择 |
| 恰好 1 个 | `/ysclaw-agent4` 或 `/comet`（无描述） | → 自动选中，进入 Step 1 |
| 多个 | `/ysclaw-agent4` 或 `/comet`（无描述） | → 列出清单让用户选择 |

<IMPORTANT>
当用户选择「创建新变更」时，**必须调用 `/comet-open`**（禁止直接调用 `/opsx:new`）。
`/comet-open` 负责完整双初始化：OpenSpec artifacts（由内部 `/opsx:new` 创建）+ `.comet.yaml` 状态文件。
直接调用 `/opsx:new` 会缺失 `.comet.yaml`，导致后续阶段判定失败。
</IMPORTANT>

**Step 1: 读取 `.comet.yaml` 状态元数据**

优先读取 `openspec/changes/<name>/.comet.yaml`。不存在时回退到 `openspec status --change "<name>" --json`、`tasks.md` 和 `docs/superpowers/` 文件检查。

**断点恢复规则**：
- 每次恢复上下文时，先重新执行 Step 0 和 Step 1，不依赖对话历史判断阶段
- 只要存在 active change 且工作区有未提交改动，必须按 `comet/reference/dirty-worktree.md` 协议处理。该协议定义了检查步骤、归因分类和禁令，本文件不重复
- 若 `phase: build`，读取 tasks.md 的下一个未勾选任务继续
- 若存在 `.yuan-sheng/inbox/root-cause-blueprint.json`，不要在 open/design 阶段读取或消费；它只在 `/comet-build` 的 RootCauseBlueprint 归一化步骤作为预输入来源
- 若 `phase: verify` 且 `verify_result: fail`，先运行 `bash "$COMET_STATE" transition <name> verify-fail`，再调用 `/comet-build`
- 若 `phase: open` 但 proposal/design/tasks 已完整，先运行 `bash "$COMET_GUARD" <change-name> open --apply` 修正状态，再继续判定
- 若 `phase: review`，只允许调用 `/comet-review`；审核失败时回到 build，审核通过后进入 archive
- 若 `phase: archive`，只允许调用 `/comet-archive`；归档成功后 change 会移动到 archive 目录，不再对原活跃目录运行 guard

**Step 2: 阶段判定**（按顺序，命中即停）

1. `archived: true` 或 change 已移入 archive → 流程已完成
2. `review_result: pass` 或 `review_result: skipped`，且 `verify_result: pass`，且 `archived` 不是 `true` → `/comet-archive`
3. `phase: review` 或 `verify_result: pass` 且 `review_result` 未通过 → `/comet-review`
4. `verify_result: fail` → `bash "$COMET_STATE" transition <name> verify-fail` 后 `/comet-build`
5. `phase: verify` 或 tasks.md 全部勾选 → `/comet-verify`
6. `phase: build` 或已有 Design Doc 但计划/执行未完成 → `/comet-build`
7. `phase: design` 或有 change 但无 Design Doc → `/comet-design`
8. `phase: open` 或有活跃 change 但 `.comet.yaml` 缺失 → `/comet-open`
9. 无活跃 change → `/comet-open`

如果元数据与文件状态冲突，以文件状态为准，修正 `.comet.yaml` 后继续。

### 预设升级条件

**hotfix → full**（满足任一即升级）：
- 改动涉及 **3+ 文件**
- 涉及架构变更（新模块、新接口、新依赖）
- 涉及数据库 schema 变更
- 修复引入新的 public API
- 修复范围超出单一函数/模块

**tweak → full**（满足任一即升级）：
- 改动涉及 **5+ 文件**
- 涉及多个模块的协调修改
- 需要新增测试用例 **5+**
- 涉及配置项的新增或删除（非值修改）

### 错误处理速查

| 场景 | 处理方式 |
|------|---------|
| `openspec list --json` 失败 | 检查本插件依赖是否安装；本地源码路径安装时运行 `npm install` 并重启 OpenCode，然后执行 `openspec init --tools opencode --force .` |
| 子 skill 不可用 | 停止流程，提示检查 `opencode-agent4` 插件完整性和 OpenCode skills 注册 |
| `.comet.yaml` 格式异常或缺失 | 以文件状态为准，用 `bash $COMET_STATE set` 修正后继续 |
| 构建/测试失败 | 返回 build 阶段修复，不进入 verify |
| change 目录结构不完整 | 按 `comet-open` 产物要求补齐 |

### 阶段衔接

<IMPORTANT>
单次 `/ysclaw-agent4` 或 `/comet` 调用从检测到的阶段开始，退出条件满足后进入下一阶段。

流转链：open → design → build → verify → review → archive

**连续执行要求**：从检测到的阶段开始，agent 必须自动走完后续所有阶段，中间不停顿等待用户输入（除非遇到需要用户决策的节点）。每个阶段完成后立即进入下一阶段，无需用户再次输入。

需要用户参与的节点（仅在这些节点暂停）：
1. brainstorming 确认设计方案
2. build 阶段选择执行方式
3. verify 不通过时决定修复或接受偏差
4. finishing-branch 选择分支处理方式
5. 独立 OpenCode 审核发现阻塞问题
6. 遇到升级条件（hotfix/tweak → 完整流程）

agent 不应跳过这些决策点；其他明确无歧义的阶段衔接必须自动继续推进，不得中途退出。
</IMPORTANT>

---

## 子命令速查

| 命令 | 阶段 | 归属 | 产物 |
|------|------|------|------|
| `/comet-open` | 1. 开启 | OpenSpec | proposal.md、design.md、tasks.md |
| `/comet-design` | 2. 深度设计 | Superpowers | Design Doc、delta spec |
| `/comet-build` | 3. 计划与构建 | Agent4 + Superpowers | `.yuan-sheng/<name>/agent3` 和 `agent4` 产物、代码提交 |
| `/comet-verify` | 4. 验证与收尾 | Agent4 + Both | PatchRegressionResult、测试报告、分支处理 |
| `/comet-review` | 5. 独立审核 | OpenCode | `.yuan-sheng/<name>/reviews/opencode-patch-review.*` |
| `/comet-archive` | 6. 归档 | Agent4 + OpenSpec | Agent5 patch、VerifiedPatchPackage、开发总结报告、delta→main spec 同步 |
| `/comet-hotfix` | 预设路径 | Agent4 + Both | 快速修复，但仍保持 PatchPlan → VerifiedPatchPackage 产物链 |
| `/comet-tweak` | 预设路径 | Agent4 + Both | 小改动，但仍保持 PatchPlan → VerifiedPatchPackage 产物链 |

```
/ysclaw-agent4
  ↓ 自动检测
/comet-open ──→ /comet-design ──→ /comet-build ──→ /comet-verify ──→ /comet-review ──→ /comet-archive
  (OpenSpec)      (Superpowers)     (PatchPlan        (PatchRegression (patch review)       (VerifiedPatchPackage
                                     + PatchCandidate) Result)                              + Agent5 handoff)

/comet（兼容入口）执行相同生命周期编排。

/comet-hotfix（预设路径，跳过 brainstorming）
  open ──→ build ──→ verify ──→ review ──→ archive
    ↑ 如触发升级条件 → 补充 Design Doc → 回到完整流程

/comet-tweak（预设路径，跳过 brainstorming 和完整 plan）
  open ──→ lightweight build ──→ light verify ──→ review ──→ archive
    ↑ 如触发升级条件 → 补充 Design Doc → 回到完整流程
```

---

## 参考附录（Reference Appendix）

### `.yuan-sheng/` 产物协议

Agent3、Agent4、Agent5 之间的机器交互产物统一放在仓库根目录的 `.yuan-sheng/<change-name>/` 下。`openspec/changes/<name>/` 只保存 OpenSpec 状态和规格生命周期文件；`docs/superpowers/` 只保存设计文档和实施计划。

初始状态下 `.yuan-sheng/` 可以不存在或为空。`<change-name>` 只有在 `/comet-open` 创建或选择 OpenSpec change 后才确定；在此之前 Agent3 如需预投递蓝图，只能写入 `.yuan-sheng/inbox/root-cause-blueprint.json`。`inbox` 是一次性收件箱，成功 canonicalize 后会被移动到 change-scoped canonical 路径。

```text
.yuan-sheng/
├── inbox/
│   └── root-cause-blueprint.json      # 一次性预输入收件箱；仅 build 阶段读取
└── <change-name>/
    ├── agent3/
    │   └── root-cause-blueprint.json  # canonical RootCauseBlueprint
    ├── agent4/
    │   ├── patch-plan.json
    │   ├── patch.diff
    │   ├── patch-candidate.json
    │   └── patch-regression-result.json
    ├── agent5/
    │   ├── patch.diff
    │   └── verified-patch-package.json
    ├── reviews/
    │   ├── opencode-patch-review.md
    │   └── opencode-patch-review.json
    └── reports/
        ├── test-report.md
        └── development-summary.md
```

硬性规则：

- `.yuan-sheng/inbox/root-cause-blueprint.json` 是预投递收件箱，不是最终协议路径；Agent4 不监听它，只在 `/comet-build` Step 1 读取，成功后移动到 canonical 路径并消费掉。
- Agent3 交给 Agent4 的 `RootCauseBlueprint` 必须落盘为 `.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json`。
- `/comet-build` 必须执行 `bash "$COMET_STATE" canonicalize-blueprint <change-name> [source-path]`，在 schema 校验通过后把 `inbox` 或显式路径 canonical 化到 `.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json`。
- 来源优先级为 canonical、显式 `source-path`、`inbox`。如果 `inbox` 和 canonical 路径同时存在，canonical 路径优先；不得无确认覆盖已有 canonical 蓝图。
- Agent4 构建产生的补丁 sidecar 必须落盘为 `.yuan-sheng/<change-name>/agent4/patch.diff`。
- Agent5 消费的补丁文件必须落盘为 `.yuan-sheng/<change-name>/agent5/patch.diff`，内容必须来自同一次 `PatchCandidate.gitDiff`。
- 测试报告必须落盘为 `.yuan-sheng/<change-name>/reports/test-report.md`。
- 独立 OpenCode 补丁审核报告必须落盘为 `.yuan-sheng/<change-name>/reviews/opencode-patch-review.md`，机器可读 sidecar 必须落盘为 `.yuan-sheng/<change-name>/reviews/opencode-patch-review.json`。
- 开发总结报告必须落盘为 `.yuan-sheng/<change-name>/reports/development-summary.md`。
- `.comet.yaml` 中的 `verification_report`、`review_report`、`review_json`、`development_summary`、`agent5_patch`、`agent5_package` 和 `root_cause_blueprint` 只能指向 change-scoped canonical 相对路径；`root_cause_blueprint` 不得指向 `.yuan-sheng/inbox/root-cause-blueprint.json`。

### .comet.yaml 字段说明

```yaml
workflow: full
phase: build
design_doc: docs/superpowers/specs/YYYY-MM-DD-topic-design.md
plan: docs/superpowers/plans/YYYY-MM-DD-feature.md
build_mode: subagent-driven-development
isolation: branch
verify_mode: light
verify_result: pending
verification_report: null
review_mode: required
review_result: pending
review_report: null
review_json: null
reviewed_at: null
development_summary: null
agent5_patch: null
agent5_package: null
root_cause_blueprint: null
branch_status: pending
verified_at: null
archived: false
```

| 字段 | 含义 |
|------|------|
| `workflow` | `full`、`hotfix` 或 `tweak` |
| `phase` | 当前阶段：`open`、`design`、`build`、`verify`、`review`、`archive`（init 统一设为 `open`，guard 负责过渡） |
| `design_doc` | 关联的 Superpowers Design Doc 路径，可为空 |
| `plan` | 关联的 Superpowers Plan 路径，可为空 |
| `build_mode` | 已选择的执行方式，可为空 |
| `isolation` | `branch` 或 `worktree`，工作区隔离方式。full 初始化可为 `null`，但只允许持续到 `/comet-build` Step 3 前；hotfix/tweak 默认 `branch` |
| `verify_mode` | `light` 或 `full`，可为空 |
| `verify_result` | `pending`、`pass` 或 `fail` |
| `verification_report` | 测试报告文件路径，verify 通过前必须指向 `.yuan-sheng/<name>/reports/test-report.md` |
| `review_mode` | `required` 或 `skip`，默认 `required`；只有用户显式跳过审核时才能设为 `skip` |
| `review_result` | `pending`、`pass`、`fail`、`needs-changes` 或 `skipped` |
| `review_report` | 独立 OpenCode 补丁审核报告路径，review 通过前必须指向 `.yuan-sheng/<name>/reviews/opencode-patch-review.md` |
| `review_json` | 审核结果 JSON sidecar，必须指向 `.yuan-sheng/<name>/reviews/opencode-patch-review.json` |
| `reviewed_at` | 独立审核完成时间，可为空 |
| `development_summary` | 开发总结报告路径，archive 前必须指向 `.yuan-sheng/<name>/reports/development-summary.md` |
| `agent5_patch` | Agent5 补丁 sidecar 路径，archive 前必须指向 `.yuan-sheng/<name>/agent5/patch.diff` |
| `agent5_package` | Agent5 `VerifiedPatchPackage` 路径，archive 前必须指向 `.yuan-sheng/<name>/agent5/verified-patch-package.json` |
| `root_cause_blueprint` | Agent3 `RootCauseBlueprint` canonical 路径，build 阶段必须指向 `.yuan-sheng/<name>/agent3/root-cause-blueprint.json`；不得指向 `inbox` |
| `branch_status` | `pending` 或 `handled`，分支处理完成后设为 `handled` |
| `verified_at` | 验证通过时间，可为空 |
| `archived` | change 是否已归档 |

可选字段：

| 字段 | 含义 |
|------|------|
| `direct_override` | `true`/`false`。full workflow 如需使用 `build_mode: direct`，必须显式设为 `true` |
| `build_command` | 项目构建命令。guard 默认只提示该命令，不自动执行；设置 `COMET_ALLOW_CONFIGURED_COMMANDS=1` 后才允许 guard 执行 |
| `verify_command` | 项目验证命令。verify guard 默认只提示该命令，不自动执行；未配置时回退到默认构建探测 |

状态机硬约束：
- `build → verify` 前，`isolation` 必须是 `branch` 或 `worktree`
- `build → verify` 前，`build_mode` 必须已选择
- `build_mode: direct` 默认只允许 `hotfix` / `tweak`；full workflow 需要 `direct_override: true`
- 这些约束同时存在于 `comet-guard.sh build --apply` 和 `comet-state.sh transition <name> build-complete`

### 脚本定位

Comet 脚本随 skill 包分发在 `comet/scripts/` 下。**不硬编码路径** — 定位一次，缓存到环境变量：

```bash
COMET_SEARCH_ROOTS=("." "$HOME/.claude/skills" "$HOME/.codex/skills" "$HOME/.cursor/skills")
COMET_GUARD="${COMET_GUARD:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-guard.sh' -type f -print -quit 2>/dev/null)}"
COMET_STATE="${COMET_STATE:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-state.sh' -type f -print -quit 2>/dev/null)}"
COMET_HANDOFF="${COMET_HANDOFF:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-handoff.sh' -type f -print -quit 2>/dev/null)}"
COMET_ARCHIVE="${COMET_ARCHIVE:-$(find "${COMET_SEARCH_ROOTS[@]}" -path '*/comet/scripts/comet-archive.sh' -type f -print -quit 2>/dev/null)}"

# 脚本定位失败时停止流程
if [ -z "$COMET_GUARD" ] || [ -z "$COMET_STATE" ] || [ -z "$COMET_HANDOFF" ] || [ -z "$COMET_ARCHIVE" ]; then
  echo "ERROR: Comet scripts not found. Ensure the comet skill is installed." >&2
  echo "Expected path pattern: */comet/scripts/comet-*.sh under project or platform skill directories" >&2
  return 1
fi
```

**自动状态更新**：guard 支持 `--apply` 参数，验证通过后自动更新 `.comet.yaml` 状态字段：

```bash
bash "$COMET_GUARD" <change-name> <phase> --apply
```

`--apply` 内部委托给 `comet-state transition`。需要直接表达状态事件时使用：

```bash
bash "$COMET_STATE" transition <change-name> open-complete
bash "$COMET_STATE" transition <change-name> design-complete
bash "$COMET_STATE" transition <change-name> build-complete
bash "$COMET_STATE" transition <change-name> verify-pass
bash "$COMET_STATE" transition <change-name> verify-fail
bash "$COMET_STATE" transition <change-name> review-pass
bash "$COMET_STATE" transition <change-name> review-fail
bash "$COMET_STATE" transition <archive-name> archived
```

**归档脚本**：一键完成归档全部步骤：

```bash
bash "$COMET_ARCHIVE" <change-name>
```

加载 comet 后，agent 应执行以上变量赋值一次，后续全程复用 `$COMET_GUARD`、`$COMET_STATE`、`$COMET_HANDOFF`、`$COMET_ARCHIVE`。

### 文件结构

```
openspec/                              # OpenSpec — WHAT
├── config.yaml
├── changes/
│   ├── <name>/                        # 活跃 change
│   │   ├── .openspec.yaml
│   │   ├── .comet.yaml
│   │   ├── proposal.md                # Why + What
│   │   ├── design.md                  # 高层架构决策
│   │   ├── specs/<capability>/spec.md # Delta 能力规格
│   │   ├── .comet/handoff/            # 脚本生成的阶段交接包
│   │   └── tasks.md                   # 任务清单
│   └── archive/YYYY-MM-DD-<name>/     # 已归档
└── specs/<capability>/spec.md         # 主 specs（归档时从 delta 覆盖）

docs/superpowers/                      # Superpowers — HOW
├── specs/YYYY-MM-DD-<topic>-design.md # 设计文档（技术 RFC，归档时标注状态）
└── plans/YYYY-MM-DD-<feature>.md      # 实施计划（文件头含 change 关联元数据）

.yuan-sheng/                           # 源生 Agent 协议产物
├── inbox/root-cause-blueprint.json     # 可选预投递；仅 build 阶段 canonical 化
└── <name>/
    ├── agent3/root-cause-blueprint.json
    ├── agent4/patch-plan.json
    ├── agent4/patch.diff
    ├── agent4/patch-candidate.json
    ├── agent4/patch-regression-result.json
    ├── agent5/patch.diff
    ├── agent5/verified-patch-package.json
    ├── reviews/opencode-patch-review.md
    ├── reviews/opencode-patch-review.json
    ├── reports/test-report.md
    └── reports/development-summary.md
```

### 最佳实践

1. **brainstorming 不可跳过** — 每次变更必须经过深度设计（hotfix 和 tweak 除外）
2. **delta spec 是活文档** — 阶段 3 期间可自由修改，归档时同步
3. **交接包由脚本生成** — OpenSpec → Superpowers 的上下文必须通过 `comet-handoff.sh` 生成 compact 可追溯摘录（必要时 `--full`），并由 guard 校验 source/hash/mode
4. **保持 tasks.md 同步** — 完成一个勾一个
5. **频繁提交** — 每个任务一次提交，message 体现设计意图
6. **先验证、再审核、再归档** — `/comet-verify` 通过并生成 `.yuan-sheng/<name>/reports/test-report.md` 后进入 `/comet-review`，独立审核通过后才执行 `/comet-archive`
7. **增量更新分级** — 小编辑、中重 brainstorming、大新 change
8. **Plan 必须关联 change** — 文件头包含 `change:` 和 `design-doc:` 元数据
9. **归档闭环** — design doc 和 plan 必须标注 `archived-with` 状态，OpenCode 审核报告、Agent5 patch、VerifiedPatchPackage 和开发总结必须在 `.yuan-sheng/` 中齐备
10. **修改已有功能** — 直接 open 新 change 即可
11. **Preset 有上限** — hotfix/tweak 满足升级条件时及时切换到完整流程
