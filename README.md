<p align="right">
  <a href="README.md"><strong>English</strong></a> ·
  <a href="README.zh-cn.md">简体中文</a>
</p>

# ForgeKit

ForgeKit is an open-source software development workflow layer for agentic coding harnesses.

It turns unresolved repository work into a file-backed development pipeline:

```text
Issue -> WorkItem -> Spec -> PatchPlan -> PatchCandidate -> Regression Evidence -> Review -> Archive
```

ForgeKit is built inside the former `oh-my-openagent` codebase. The underlying runtime still uses the OpenCode plugin adapter, shared tooling, hooks, skills, MCP integrations, LSP support, and compatibility assets from that project. The product surface is being refocused around ForgeKit: issue discovery, specification, patch planning, implementation, verification, review, and archival.

> Status: active refactor. ForgeKit is opt-in and disabled by default. Compatibility paths remain intentionally available while the migration completes.

## Quick Start

1. Install the current package:

```bash
bunx oh-my-openagent install
```

2. Enable ForgeKit in `.opencode/oh-my-openagent.jsonc`:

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

3. Restart OpenCode so the ForgeKit commands, skills, and guarded patch-builder agent are registered.

4. Start with repository discovery:

```text
/issue-scout
Scan this repository for unresolved issues, TODO/FIXME comments, and maintainer notes. Create ForgeKit handoff bundles.
```

5. Continue with a scoped change:

```text
/forgekit
Use the highest-priority IssueScout bundle and walk it through spec, plan, patch, verification, review, and archive.
```

For focused work, use `/hotfix` for a bug fix or `/tweak` for a small docs/config/prompt change.

## What ForgeKit Adds

ForgeKit is not just another prompt bundle. It gives agents a structured maintenance workflow with explicit artifacts and phase gates.

- **IssueScout** collects unresolved work from issues, local exports, TODO/FIXME comments, and future CI signals.
- **SpecPlanner** turns ambiguous requests into scoped specifications and implementation plans.
- **PatchBuilder** implements only after a plan exists and the required contracts are satisfied.
- **Verifier** records test and regression evidence before work is treated as complete.
- **Reviewer** checks patch quality, evidence, and integration risk.
- **Archivist** syncs final artifacts and closes the change lifecycle.

The goal is simple: make AI development agents behave more like disciplined open-source maintainers.

## Workflow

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

ForgeKit treats files as source of truth. Chat can explain decisions, but durable artifacts drive the workflow.

## Usage Guide

### 1. Discover Work

Use `/issue-scout` when you want ForgeKit to inspect unresolved work before implementation.

Good inputs include:

- A pasted issue or bug report.
- A local issue export in JSON or JSONL.
- Repository TODO/FIXME comments.
- Maintainer notes about expected behavior.
- Failing command output or CI snippets.

Example:

```text
/issue-scout
Scan local TODO/FIXME comments and create handoff bundles for anything actionable.
```

Expected output:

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

### 2. Pick A WorkItem

Open `.forgekit/work/manifest.json` and choose one bundle. Actionable bundles can move directly to reproduction and patch planning. Bundles marked `needs-clarification` should stay with IssueScout or the maintainer until expected behavior, reproduction input, and evidence are clear.

### 3. Plan Before Editing

Use `/spec-plan` or `/forgekit` to turn the selected bundle into a scoped plan.

```text
/spec-plan
Use .forgekit/work/<issue-id>/ as input. Produce the spec and PatchPlan. Do not implement until the plan is confirmed.
```

### 4. Build The Patch

Use `/patch-build` only after the plan is confirmed.

```text
/patch-build
Implement the confirmed PatchPlan with the smallest scoped diff. Preserve the file-backed artifacts.
```

### 5. Verify And Review

Run verification before treating the change as complete.

```text
/patch-verify
Run targeted regression checks, record evidence, and update the ForgeKit artifacts.
```

Then run review:

```text
/patch-review
Review the patch, evidence, risks, and archive readiness.
```

### 6. Archive

Use `/change-archive` only after the patch has implementation evidence, regression evidence, and review approval.

```text
/change-archive
Archive the verified change and sync the final workflow state.
```

## Commands

When ForgeKit is enabled, the user-facing command set is ForgeKit-first:

| Command | Purpose |
| --- | --- |
| `/forgekit` | Start the structured ForgeKit patch workflow. |
| `/issue-scout` | Collect unresolved repository work and create handoff bundles. |
| `/spec-plan` | Produce design/spec artifacts before implementation. |
| `/patch-build` | Build according to the confirmed plan. |
| `/patch-verify` | Verify implementation artifacts and test evidence. |
| `/patch-review` | Run independent patch review before archival. |
| `/change-archive` | Archive an approved and verified change. |
| `/hotfix` | Use a focused bug-fix path with lighter planning. |
| `/tweak` | Use a small-change path for docs, prompts, config, or local edits. |

Legacy command names from the previous Agent4/Comet surface remain available through compatibility layers where needed. New workflows should use the ForgeKit names above.

## IssueScout

IssueScout is the exploration agent layer for open-source maintenance. It discovers unresolved work and turns it into downstream development tasks.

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

Current inputs:

- Inline issue objects supplied by a caller or tool.
- Local JSON issue arrays.
- Local JSONL issue streams.
- Repository `TODO` / `FIXME` comments with file-and-line evidence.

Current outputs:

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

The core package behind this is `@oh-my-opencode/forgekit-core`, currently located at `packages/forgekit-core`. It exposes harness-neutral primitives such as:

- `repo_profile`
- `issue_source_load`
- `todo_source_scan`
- `issue_collect`
- `issue_cluster`
- `task_bundle_create`
- `issue_scout_run`

Actionable work is routed to `Reproducer`, `PatchBuilder`, `Verifier`, and `Reviewer`. Vague work is marked `needs-clarification` with concrete questions instead of being guessed into implementation.

## Enable ForgeKit

ForgeKit is opt-in. Add this to `.opencode/oh-my-openagent.jsonc` or your user config:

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

Restart OpenCode after changing this setting. Commands, skills, and agents are registered during plugin startup.

## Install

The published package and CLI are still in the `oh-my-openagent` / `oh-my-opencode` transition period. Use the existing installer while ForgeKit becomes the primary product surface.

```bash
bunx oh-my-openagent install
```

The original package name is also still supported:

```bash
bunx oh-my-opencode install
```

For the Codex Light edition, the installer remains:

```bash
npx lazycodex-ai install
```

ForgeKit itself currently targets the OpenCode adapter surface. The Codex Light package remains a separate compatibility/distribution path for portable components.

## Architecture

ForgeKit is layered over the existing runtime instead of replacing it all at once.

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

The important boundary is intentional: ForgeKit code should use ForgeKit-facing modules. Old names should stay isolated in compatibility modules unless a legacy config key, command, state file, or resource path must remain supported.

## Common Flows

### From Repository TODO To Patch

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

### Hotfix Path

Use this when the bug is already concrete and does not need broad discovery.

```text
/hotfix
Reproduce the reported failure, create a small PatchPlan, implement the fix, verify it, and prepare review evidence.
```

### Tweak Path

Use this for small docs, prompt, config, or naming edits.

```text
/tweak
Make the requested local edit, run the smallest relevant checks, and record the result.
```

### Full Maintainer Path

Use this when the request is broad, ambiguous, or issue-driven.

```text
/issue-scout -> /spec-plan -> /patch-build -> /patch-verify -> /patch-review -> /change-archive
```

## File-Backed Protocol

ForgeKit names the logical artifact chain as:

- `RootCauseBlueprint`
- `PatchPlan`
- `PatchCandidate`
- `PatchRegressionResult`
- `VerifiedPatchPackage`

During the compatibility migration, artifact storage still uses existing paths:

```text
.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
.yuan-sheng/<change-name>/agent4/patch-plan.json
.yuan-sheng/<change-name>/agent4/patch.diff
.yuan-sheng/<change-name>/agent4/patch-candidate.json
.yuan-sheng/<change-name>/agent4/patch-regression-result.json
.yuan-sheng/<change-name>/agent5/verified-patch-package.json
```

ForgeKit also reads current change state from the compatibility state file:

```text
openspec/changes/<change-name>/.comet.yaml
```

Those names are compatibility storage facts, not the ForgeKit product vocabulary.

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

## Fail-Closed Rules

ForgeKit should stop rather than invent missing workflow state.

It fails closed when:

- `RootCauseBlueprint` is missing or invalid.
- A blueprint still points at `.yuan-sheng/inbox/` instead of a change-scoped path.
- `PatchPlan` has not been confirmed before implementation.
- `PatchCandidate` is not backed by a real `git diff`.
- Regression evidence is missing or stale.
- A verified package contains mismatched upstream object IDs.
- Regression commands are unsafe.
- Patch-builder permissions are widened beyond guarded defaults.

## Relationship To oh-my-openagent

ForgeKit is the new workflow layer being carved out of the previous oh-my-openagent system.

What stays useful from the original runtime:

- OpenCode plugin lifecycle integration.
- Command and skill loading.
- Hook composition and safety guards.
- LSP and MCP integrations.
- Background execution support.
- Rules injection and comment checking.
- Compatibility with existing config, commands, skills, and state files.

What changes in ForgeKit:

- The primary vocabulary moves from Agent4/Comet/Sisyphus-style names to open-source maintenance roles.
- The main workflow starts from issues and repository signals, not generic agent activation.
- Durable artifacts and validation gates become the center of the product.
- Compatibility assets are isolated behind ForgeKit-facing facades.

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

## Development

This repository uses Bun for the main TypeScript workspace.

Common checks:

```bash
bun test packages/forgekit-core/src/triage.test.ts \
  packages/omo-opencode/src/features/forgekit-triage/tool-runner.test.ts \
  packages/omo-opencode/src/features/forgekit-triage/resources.test.ts

bun run --cwd packages/forgekit-core typecheck
bun run --cwd packages/omo-opencode typecheck
```

Full workspace checks are broader and may build Codex/OpenCode distribution assets:

```bash
bun run typecheck
bun test
```

OpenCode-connected changes must also be exercised through the repository QA scripts and evidence should be recorded under `.omo/evidence/`.

## Documentation

- [ForgeKit Guide](docs/guide/forgekit.md)
- [ForgeKit Troubleshooting](docs/troubleshooting/forgekit.md)
- [Workflow Design](forge-kit/docs/forgekit-workflow-design.md)
- [Implementation Plan](forge-kit/docs/forgekit-implementation-plan.md)
- [Roadmap](ROADMAP.md)

## Current Limitations

ForgeKit is still in migration. The current implementation has the IssueScout core, ForgeKit workflow facade, compatibility config, prompt resources, and guarded patch-builder surface. Remaining product work includes:

- GitHub issue ingestion.
- CI failure normalization.
- Dry-run/read-only IssueScout mode.
- Richer subtask fields such as `scope`, `acceptance`, and `suggestedCommands`.
- Cleaner release packaging once the ForgeKit naming fully replaces the transition-era package surface.

## License

This project currently retains the repository license and package metadata from the original codebase. See [LICENSE.md](LICENSE.md).
