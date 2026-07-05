# ForgeKit 实施计划

## 状态

本文档描述 ForgeKit 工作流在当前代码库中的落地计划。实施原则是小步、可验证、可回滚，并尽量把旧命名限制在兼容边界。

## 约束

- 每个阶段完成前必须验证。
- 触及 OpenCode plugin 行为时必须运行真实 OpenCode QA 并记录 evidence。
- 不直接覆盖现有用户路径。
- 不破坏现有发布结构和兼容入口。
- 不让 ForgeKit 安全默认值被宽松配置覆盖。
- ForgeKit 状态事实来源必须是状态文件和机器产物，不是聊天总结。
- 兼容存储路径可以保留旧名称，但新功能命名优先使用 ForgeKit 语义。

## 阶段 0：准备与基线

### 任务

- [ ] 创建工作分支或确认当前工作区隔离。
- [ ] 记录当前仓库测试基线。
- [ ] 记录源项目兼容资源测试基线。
- [ ] 建立 QA evidence 目录：

```text
.omo/evidence/<YYYYMMDD>-forgekit-baseline/
```

### 验证

```bash
bun test
bun run typecheck
# optional: run source-project compatibility tests when available
```

如测试耗时过长，先记录可运行的最小相关测试集，但最终 OpenCode 连接行为仍需 QA evidence。

## 阶段 1：兼容资源引入

### 目标

把兼容资源作为 ForgeKit workflow feature 的底层资源引入，但不改变默认运行行为。

### 文件范围

```text
packages/omo-opencode/src/features/ysclaw-agent4/
  commands/
  skills/
  schemas/
  tools/
  runtime/
```

### 任务

- [ ] 新建兼容 resource bundle 目录。
- [ ] 复制兼容 commands、skills、schemas 和 deterministic tools。
- [ ] 添加资源完整性测试，确认关键文件存在。
- [ ] 添加 schema parse 测试。
- [ ] 保持资源 bundle 不作为新用户可见主入口。

### 验证

```bash
node --check packages/omo-opencode/src/features/ysclaw-agent4/tools/ysclaw-agent4-tools.js
node packages/omo-opencode/src/features/ysclaw-agent4/tools/ysclaw-agent4-tools.js validate root-cause-blueprint <fixture>
bun test packages/omo-opencode/src/features/ysclaw-agent4/resources.test.ts
```

### 完成标准

- 兼容资源在仓库内可定位。
- 所有 JSON schema 可解析。
- JS tool 语法检查通过。
- 尚未接入 runtime，不影响现有行为。

## 阶段 2：ForgeKit 配置与注册层

### 目标

新增 `forgekit.enabled`，开启时注册 ForgeKit-facing commands、skills 和 patch agent。`agent4.enabled` 仅作为兼容 fallback。

### 任务

- [ ] 扩展 config schema：

```jsonc
{
  "forgekit": {
    "enabled": false,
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

- [ ] 添加默认值和配置合并测试。
- [ ] 在 skill context 中注册 ForgeKit workflow skills path。
- [ ] 在 command loader 中注册 ForgeKit-facing commands。
- [ ] 新增 ForgeKit patch agent。
- [ ] 确保 patch agent 权限默认收紧。
- [ ] 添加测试：`forgekit.enabled=false` 时无行为变化。
- [ ] 添加测试：`forgekit.enabled=true` 时 commands、skills、agent 可发现。
- [ ] 添加测试：`agent4.enabled=true` 仍保持兼容行为。

### 验证

```bash
bun test packages/omo-opencode/src/config/schema.test.ts
bun test packages/omo-opencode/src/features/forgekit-workflow/resources.test.ts
bun run --cwd packages/omo-opencode typecheck
```

### 完成标准

- 默认不影响现有行为。
- 开启 ForgeKit 后能发现新命名 commands、skills 和 agent。
- 兼容配置仍可工作。
- ForgeKit 安全默认值不会被 `"allow"` 等标量权限覆盖。

## 阶段 3：Bootstrap 注入

### 目标

在 ForgeKit 会话中注入简短、稳定、去重的操作契约。

### 任务

- [ ] 新增或更新 `features/forgekit-workflow/runtime/bootstrap.ts`。
- [ ] 定义 ForgeKit bootstrap marker。
- [ ] 为旧 marker 保留兼容去重。
- [ ] 注入内容只包含：
  - [ ] 结构化产物链。
  - [ ] artifact root 事实路径。
  - [ ] change state file。
  - [ ] PatchPlan 先确认再改代码。
  - [ ] 回归证据必需。
  - [ ] 失败关闭条件。
- [ ] 接入 messages transform。
- [ ] 确保同一 session 只注入一次。
- [ ] 添加 bootstrap 缓存和去重测试。

### 验证

```bash
bun test packages/omo-opencode/src/plugin/messages-transform.test.ts
```

### 完成标准

- ForgeKit bootstrap 能注入。
- 重复 transform 不会重复注入。
- 旧 bootstrap marker 仍可防止重复注入。
- 非 ForgeKit 会话不受影响。

## 阶段 4：Tool Wrapper

### 目标

将 deterministic compatibility tool 包装成可由 runtime 调用的稳定能力。

### 任务

- [ ] 新增或保留 wrapper：

```text
features/ysclaw-agent4/runtime/tool-runner.ts
```

- [ ] 支持命令：
  - [ ] `validate root-cause-blueprint`
  - [ ] `plan`
  - [ ] `candidate`
  - [ ] `normalize-regression`
  - [ ] `package`
- [ ] 限制工作目录和路径。
- [ ] 捕获 stdout/stderr/exit code。
- [ ] 添加 fixture 测试。
- [ ] 不先改写 JS tool，避免引入迁移风险。

### 验证

```bash
bun test packages/omo-opencode/src/features/ysclaw-agent4/runtime/tool-runner.test.ts
node --check packages/omo-opencode/src/features/ysclaw-agent4/tools/ysclaw-agent4-tools.js
```

### 完成标准

- runtime 能稳定调用 deterministic tool。
- schema 失败、ID 不一致、安全命令失败能向上返回明确错误。

## 阶段 5：Change State 适配

### 目标

让 runtime 理解 change state file 和 artifact root 的基本状态，但不重新发明生命周期脚本。

### 任务

- [ ] 新增或保留路径工具：

```text
features/ysclaw-agent4/runtime/paths.ts
```

- [ ] 新增或保留状态读取：

```text
features/ysclaw-agent4/runtime/comet-state.ts
```

- [ ] 支持读取 active change、phase、design doc、plan、root cause blueprint、verification report、review report、verified package。
- [ ] 检查 state file 中的 root cause blueprint 不得指向 inbox。
- [ ] 检查 canonical 路径是否符合 artifact root。

### 验证

```bash
bun test packages/omo-opencode/src/features/ysclaw-agent4/runtime/comet-state.test.ts
```

### 完成标准

- 能读取和验证兼容状态。
- 不修改 state file，除非后续阶段明确实现 state transition wrapper。
- 错误路径会失败关闭。

## 阶段 6：Hook 冲突控制

### 目标

ForgeKit 会话中减少普通 autonomy hooks 对结构化流程的干扰。

### 任务

- [ ] 定义 ForgeKit session predicate。
- [ ] 在 chat message、event hook、messages transform 相关路径中使用 predicate。
- [ ] 保留安全 hook。
- [ ] 降级或条件禁用会跳过确认、自动推进或重复注入的 hook。
- [ ] 添加测试：ForgeKit session 不会自动跳过 PatchPlan 确认。
- [ ] 添加测试：非 ForgeKit session 行为保持不变。

### 验证

```bash
bun test packages/omo-opencode/src/plugin/chat-message.test.ts
bun test packages/omo-opencode/src/plugin/event-hook-dispatcher.forgekit-compat.test.ts
```

### 完成标准

- ForgeKit 会话不会被普通 hook 推进到违反结构约束的阶段。
- 非 ForgeKit 会话行为保持不变。

## 阶段 7：Issue Scout MVP

### 目标

加入探索 Agent，收集仓库未解决 issue，整理成后续 Agent 可执行的子任务。

### 文件范围

```text
packages/omo-opencode/src/features/forgekit-triage/
packages/forgekit-core/
```

### 任务

- [ ] 定义 WorkItem / IssueBundle schema。
- [x] 支持从 local TODO/FIXME comments 收集输入。
- [ ] 支持从 GitHub issues、CI failure 和 repo metadata 收集输入。
- [ ] 输出 `brief.md`、`context.md`、`subtasks.jsonl`、`routing.md`。
- [ ] 给每个子任务附 evidence、scope、acceptance 和 suggested agent。
- [ ] 添加 `/issue-scout` command。
- [ ] 添加只读模式和 dry-run 模式。

### 验证

```bash
bun test packages/forgekit-core
bun test packages/omo-opencode/src/features/forgekit-triage
```

### 完成标准

- 可以在不改代码的情况下生成 issue work bundle。
- 输出可被后续计划和构建阶段消费。
- 外部输入不会被直接当作 shell 命令执行。

## 阶段 8：真实 OpenCode QA

### 目标

证明 ForgeKit 在真实 plugin 环境中可用。

### 任务

- [ ] 证明 ForgeKit-facing command 可见。
- [ ] 证明 ForgeKit bootstrap 注入。
- [ ] 证明 deterministic tool wrapper 可执行 schema 校验。
- [ ] 证明相关 hook 行为触发或被正确抑制。
- [ ] 保存 evidence：

```text
.omo/evidence/<YYYYMMDD>-forgekit/
```

### 验证

```bash
bash .agents/skills/opencode-qa/scripts/lib/common.sh --self-check
bash .agents/skills/opencode-qa/scripts/server-smoke.sh
bash .agents/skills/opencode-qa/scripts/sse-hook-probe.sh --self-test
bun run --cwd packages/omo-opencode typecheck
git diff --check
```

### 完成标准

- evidence 文件存在。
- QA 输出证明隔离环境和目标行为。
- typecheck、focused tests、diff hygiene 通过。

## 阶段 9：文档与迁移说明

### 目标

让用户理解 ForgeKit workflow 与兼容入口的关系。

### 任务

- [ ] 更新 guide：
  - [ ] ForgeKit 是什么。
  - [ ] `/forgekit` 如何使用。
  - [ ] `/issue-scout` 如何生成子任务。
  - [ ] patch lifecycle 如何交接。
  - [ ] state file 和 artifact root 协议。
- [ ] 更新 troubleshooting：
  - [ ] 找不到 ForgeKit commands。
  - [ ] state file 不一致。
  - [ ] schema 校验失败。
  - [ ] hook 被 ForgeKit 抑制。
  - [ ] deterministic tool 运行失败。
- [ ] 明确旧命名是兼容入口，不是新主线命名。

### 验证

```bash
rg -n "Agent4|Comet|ysclaw|agent4|comet" docs forge-kit packages/omo-opencode/src/features/forgekit-workflow
```

### 完成标准

- 新文档使用 ForgeKit 语义。
- 旧命名只在兼容说明、协议常量、兼容测试和历史迁移说明中出现。

## 风险与缓解

### 风险：兼容入口与 ForgeKit 命名混乱

- 新实现用 ForgeKit 命名。
- 旧命名集中在 compatibility adapter 和 compatibility tests。
- 用户文档明确旧命名是兼容入口。

### 风险：autonomy hook 与失败关闭冲突

- ForgeKit session 中禁用或降级冲突 hook。
- 保留安全 hook 和验证 hook。
- 添加回归测试覆盖。

### 风险：复制资源后漂移

- 资源 bundle 保持兼容 shim 定位。
- 新能力逐步迁移到 ForgeKit-native modules。
- 每次迁移保留旧导入路径测试。

### 风险：安全默认值被覆盖

- patch agent config 单独加 guard。
- 低权限默认值在测试中固定。
- 宽松标量权限不得覆盖 ForgeKit contract。

## 第一批建议提交拆分

1. `feat: add ForgeKit workflow facade`
2. `feat: add ForgeKit config and registration gates`
3. `feat: inject ForgeKit bootstrap in enabled sessions`
4. `feat: wrap deterministic patch tools`
5. `feat: add Issue Scout triage workflow`
6. `test: cover ForgeKit config, resources, bootstrap, and triage`
7. `qa: record ForgeKit OpenCode evidence`
8. `docs: document ForgeKit workflow and compatibility boundaries`

## 当前推荐下一步

继续清理 user-facing 和 implementation-facing 的旧命名残留。每一步只做一个可验证边界，保留兼容事实，避免破坏旧配置、旧命令和旧 skill。
