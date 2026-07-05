# ForgeKit Features Reference

ForgeKit is the primary user-facing workflow layer for structured open-source software development. It sits on top of the existing OpenCode plugin runtime and exposes maintainer-oriented commands, roles, artifacts, and verification gates.

---

## ForgeKit Workflow

ForgeKit models development as a durable lifecycle:

```text
Issue -> WorkItem -> Spec -> PatchPlan -> PatchCandidate -> Regression Evidence -> Review -> Archive
```

Enable it with:

```jsonc
{
  "forgekit": {
    "enabled": true
  }
}
```

ForgeKit is disabled by default. When enabled, it registers ForgeKit-facing commands, workflow skills, bootstrap guidance, and the guarded `forgekit-patch-builder` agent.

---

## Commands

| Command | Purpose |
| --- | --- |
| `/forgekit` | Main structured development entry. |
| `/issue-scout` | Collect unresolved issues and prepare handoff bundles. |
| `/spec-plan` | Produce design/spec artifacts and implementation planning context. |
| `/patch-build` | Build according to the confirmed spec and PatchPlan. |
| `/patch-verify` | Verify implementation artifacts, tests, regression evidence, and branch state. |
| `/patch-review` | Run independent patch review before archive. |
| `/change-archive` | Archive an approved and verified change. |
| `/hotfix` | Focused bug-fix path that keeps patch contracts but reduces design ceremony. |
| `/tweak` | Small non-bug edit path for docs, prompt, config, or wording changes. |

Compatibility command names remain available only for migration and diagnostics when their compatibility config is enabled. New usage should prefer the ForgeKit commands above.

---

## Roles

| ForgeKit Role | Runtime Surface | Responsibility |
| --- | --- | --- |
| `Maintainer` | Main orchestration runtime | Owns the request, selects the next stage, and keeps work moving. |
| `IssueScout` | `packages/forgekit-core` triage primitives | Collects unresolved issues and creates handoff bundles. |
| `RepoScout` | Search, LSP, and repository tools | Maps files, tests, symbols, logs, and impact surface. |
| `SpecPlanner` | OpenSpec lifecycle skills | Converts requests into change specs and implementation plans. |
| `PatchBuilder` | `forgekit-patch-builder` | Implements only after PatchPlan confirmation. |
| `Verifier` | Test and regression evidence flow | Runs targeted checks and records proof. |
| `Reviewer` | Independent review phase | Checks patch quality, risk, and evidence sufficiency. |
| `Archivist` | Archive phase | Finalizes state and syncs completed change artifacts. |

Internal agent names from the underlying implementation are treated as compatibility details, not the primary ForgeKit vocabulary.

---

## IssueScout

IssueScout is the exploration agent for open-source maintenance. It collects unresolved issues, normalizes them into work items, clusters related work, and writes handoff bundles for downstream development.

Core operations:

- `repo_profile` - Summarize repository metadata and maintenance context.
- `issue_source_load` - Read local JSON or JSONL issue exports and normalize them into ForgeKit work items.
- `issue_collect` - Normalize issue input into actionable work items.
- `issue_cluster` - Group related issues by component, labels, and text similarity.
- `task_bundle_create` - Write downstream handoff material.
- `issue_scout_run` - Run collection, clustering, bundle creation, and manifest writing in one pass.

Bundle layout:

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

Actionable issues route to `Reproducer`, `PatchBuilder`, `Verifier`, and `Reviewer`. Issues without enough detail are marked `needs-clarification`.

---

## File-Backed Contracts

ForgeKit treats files as source-of-truth workflow state.

| Contract | Path |
| --- | --- |
| Change state | `openspec/changes/<change-name>/.comet.yaml` compatibility state file |
| Machine artifacts | `.yuan-sheng/<change-name>/` compatibility artifact root |
| Issue handoff | `.forgekit/work/<issue-id>/` |
| Root cause blueprint | `.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json` |
| Patch plan | `.yuan-sheng/<change-name>/agent4/patch-plan.json` |
| Patch diff | `.yuan-sheng/<change-name>/agent4/patch.diff` |
| Patch candidate | `.yuan-sheng/<change-name>/agent4/patch-candidate.json` |
| Regression result | `.yuan-sheng/<change-name>/agent4/patch-regression-result.json` |
| Verified package | `.yuan-sheng/<change-name>/agent5/verified-patch-package.json` |

The `.comet.yaml` filename and `.yuan-sheng` directory are compatibility storage formats. They remain stable so existing workflow assets keep working, but ForgeKit documentation and prompts should describe them as state and artifact paths rather than primary product concepts.

`.yuan-sheng/inbox/` is only an intake location. Downstream ForgeKit work requires change-scoped canonical paths.

---

## Guardrails

ForgeKit fails closed when required contracts are missing or inconsistent:

- RootCauseBlueprint is missing or fails schema validation.
- PatchPlan has not been confirmed before implementation.
- PatchCandidate is not backed by a real `git diff`.
- Regression evidence is missing, stale, or unsafe.
- VerifiedPatchPackage IDs do not match upstream artifacts.
- Patch-builder permissions are broadened beyond guarded defaults.
- Ordinary autonomy hooks would bypass ForgeKit phase gates.

Safety hooks such as write guards, rules injection, output transforms, LSP diagnostics, and fallback handling remain active.

---

## Background Work

The base runtime still supports delegated and background work for repository exploration, implementation support, and verification. ForgeKit uses those primitives through role-based routing instead of exposing old agent mythology as the main user model.

Typical patterns:

```text
Use IssueScout to prepare issue bundles.
Use RepoScout to map relevant files and tests.
Use PatchBuilder only after PatchPlan confirmation.
Use Verifier to run and record regression evidence.
```

Background work inherits the active session directory. If a repository requires all scratch files to stay under the project, add that rule to `AGENTS.md`.

---

## Workcells

Lower-level parallel team coordination remains available through `team_mode.enabled`. In ForgeKit language, treat it as an optional workcell mechanism for independent research, review, or verification lanes.

It exposes the existing `team_*` tools and shared mailbox/tasklist storage. Use it when multiple independent lanes can run safely in parallel; do not use it to bypass ForgeKit spec, patch, verification, or review gates.

See the [Team Mode Guide](../guide/team-mode.md) for detailed configuration.

---

## Categories

Categories are model-routing presets used when ForgeKit or the base runtime delegates work.

| Category | Use Case |
| --- | --- |
| `quick` | Small edits, cheap checks, simple lookups. |
| `deep` | Autonomous implementation or debugging requiring research. |
| `ultrabrain` | Hard architecture, root-cause analysis, and high-effort reasoning. |
| `visual-engineering` | Frontend, UI, screenshots, diagrams, and visual work. |
| `artistry` | Creative or exploratory generation. |
| `writing` | Documentation, release notes, and prose. |
| `unspecified-low` | Default low-cost fallback. |
| `unspecified-high` | Default high-effort fallback. |

Custom categories can override model, fallback models, prompt append content, temperature, reasoning effort, tool access, and prompt-token limits.

---

## Tools

ForgeKit reuses the existing tool runtime:

- LSP tools for definitions, references, symbols, diagnostics, and rename preparation.
- Search tools for repository exploration.
- Background task tools for long-running delegated work.
- Skill tools for loading domain workflows.
- Optional hash-anchored edit support when `hashline_edit` is enabled.
- Optional MCPs from built-in servers, `.mcp.json`, and skill-embedded frontmatter.

Tool availability remains config-gated. ForgeKit adds workflow constraints on top of those tools rather than replacing the runtime.

---

## Configuration Surface

Primary ForgeKit config:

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

| Option | Default | Meaning |
| --- | --- | --- |
| `enabled` | `false` | Enables ForgeKit surfaces. |
| `commands` | `true` | Registers ForgeKit command aliases. |
| `skills` | `true` | Registers bundled lifecycle and contract skills. |
| `bootstrap` | `true` | Injects ForgeKit operating rules into patch-builder sessions. |
| `strict_contracts` | `true` | Keeps schema, path, and safety-contract checks active. |
| `disable_conflicting_autonomy_hooks` | `true` | Suppresses ordinary autonomy hooks that could skip phase gates. |
| `root` | `.yuan-sheng` | Compatibility artifact root for machine patch-chain files. |
| `review_required` | `true` | Documents review-before-archive expectation. |

See the [Configuration Reference](./configuration.md) for the full runtime configuration surface.

---

## Architecture Snapshot

- ForgeKit core package: `packages/forgekit-core`
- OpenCode adapter resources: `packages/omo-opencode/src/features/forgekit-triage`
- ForgeKit workflow resources: `packages/omo-opencode/src/features/forgekit-workflow`
- Compatibility resource bundle: `packages/omo-opencode/src/features/ysclaw-agent4`
- Config facade: `forgekit`
- Visible patch agent: `forgekit-patch-builder`
- Primary guide: [ForgeKit Workflow](../guide/forgekit.md)

The compatibility resource directory still contains historical implementation names. Those names are not the intended user-facing ForgeKit vocabulary.
