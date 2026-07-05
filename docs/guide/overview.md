# What Is ForgeKit?

ForgeKit is a structured open-source development workflow layer for OpenCode. It turns issue triage, repository exploration, spec planning, patch production, verification, and review into one file-backed lifecycle.

ForgeKit is opt-in. Existing OpenCode sessions keep working as before unless you enable `forgekit.enabled`.

---

## Quick Start

### Installation

Paste this into your LLM agent session:

```text
Install and configure ForgeKit by following the instructions here:
https://raw.githubusercontent.com/code-yeongyu/oh-my-openagent/refs/heads/dev/docs/guide/installation.md
```

Or read the full [Installation Guide](./installation.md) for manual setup, provider authentication, and troubleshooting.

### Enable ForgeKit

Add this to your project config:

```jsonc
{
  "forgekit": {
    "enabled": true
  }
}
```

Restart OpenCode after changing the setting. ForgeKit commands, skills, and guarded patch agents are registered during startup.

### Your First ForgeKit Task

Use `/forgekit` for a structured patch lifecycle:

```text
/forgekit fix the failing parser tests and preserve backwards compatibility
```

Use `/issue-scout` when starting from unresolved issues:

```text
/issue-scout collect actionable open issues and prepare development handoff bundles
```

---

## Workflow

ForgeKit organizes open-source work as explicit lifecycle stages:

```text
Issue -> WorkItem -> Spec -> PatchPlan -> PatchCandidate -> Regression Evidence -> Review -> Archive
```

The lifecycle is intentionally file-backed:

- Change state: `openspec/changes/<change-name>/.comet.yaml`
- Patch artifacts: `.yuan-sheng/<change-name>/`
- Issue handoff bundles: `.forgekit/work/<issue-id>/`

This keeps chat history useful but non-authoritative. Downstream agents and reviewers can inspect durable files instead of trusting a conversation transcript.

---

## Roles

ForgeKit uses maintainer-oriented role names:

| Role | Responsibility |
| --- | --- |
| `Maintainer` | Owns the request, selects the next stage, and keeps the lifecycle moving. |
| `IssueScout` | Collects unresolved issues and creates development handoff bundles. |
| `RepoScout` | Maps relevant source files, tests, logs, and impact surface. |
| `SpecPlanner` | Converts the request into a concrete spec and implementation plan. |
| `PatchBuilder` | Implements only after the PatchPlan is confirmed. |
| `Verifier` | Runs targeted tests and records regression evidence. |
| `Reviewer` | Reviews patch quality, evidence, and archive readiness. |
| `Archivist` | Archives the completed change and syncs final state. |

The visible patch agent is `forgekit-patch-builder`. Its permissions are guarded by default: patch work cannot silently broaden into unrestricted edits, web access, or delegation.

---

## Commands

| Command | Purpose |
| --- | --- |
| `/forgekit` | Main structured development entry. |
| `/issue-scout` | Start from issues or maintainer requests and prepare handoff material. |
| `/spec-plan` | Produce spec, design, and implementation planning artifacts. |
| `/patch-build` | Build according to the confirmed plan. |
| `/patch-verify` | Verify implementation, tests, evidence, and branch state. |
| `/patch-review` | Run independent patch review before archive. |
| `/change-archive` | Archive an approved and verified change. |
| `/hotfix` | Focused bug-fix path with reduced design ceremony. |
| `/tweak` | Small non-bug edit path for docs, prompts, or config. |

Legacy implementation command names remain available only as compatibility aliases when their compatibility config is enabled. New docs and new workflows should use the ForgeKit command surface above.

---

## Work Modes

### ForgeKit Mode

Use ForgeKit for open-source patches that need issue context, reproducible evidence, and review gates. It is the recommended mode for bug fixes, feature changes, regressions, CI failures, and maintainer-driven work.

### Autonomous Work Mode

For simple tasks that do not need the full ForgeKit contract, the base orchestration layer can still run direct autonomous work. This is useful for small local edits, quick exploration, and one-off maintenance.

### Planning Mode

For multi-step or ambiguous work, use a planning pass before implementation. ForgeKit formalizes that plan into change artifacts when `forgekit.enabled` is active.

---

## Model Routing

ForgeKit does not require users to pick a model for every stage. The runtime routes work by role and category:

- `quick` for small edits and inexpensive checks.
- `deep` for complex implementation and debugging.
- `ultrabrain` for difficult architecture or root-cause reasoning.
- `visual-engineering` for UI, screenshots, and design-heavy work.
- `writing` for docs, changelogs, and prose.

You can still override agents, categories, models, fallback chains, and permissions in the configuration reference.

---

## Why ForgeKit Exists

Single-agent coding often fails at the handoff boundaries: unclear issue intake, missing repro steps, undocumented assumptions, partial verification, and review that cannot tell what was actually proven.

ForgeKit addresses those gaps with:

- **Issue-to-task handoff.** IssueScout turns unresolved issues into concrete subtasks and routing notes.
- **File-backed contracts.** Specs, plans, patches, regression evidence, and review reports live in predictable paths.
- **Guarded patch building.** PatchBuilder works under restrictive defaults and confirmed plans.
- **Verification evidence.** Verifier records what ran, what passed or failed, and why it covers the change.
- **Review before archive.** Reviewer checks implementation quality and evidence before final archive.
- **Compatibility underneath.** Existing runtime primitives remain available, but ForgeKit is the user-facing workflow vocabulary.

---

## What's Next

- **[ForgeKit Workflow Guide](./forgekit.md)** - Commands, roles, artifact paths, and lifecycle details
- **[Installation Guide](./installation.md)** - Setup instructions, provider authentication, and troubleshooting
- **[Configuration Reference](../reference/configuration.md)** - Full config options with examples
- **[Features Reference](../reference/features.md)** - ForgeKit feature surface and runtime capabilities
- **[Agent-Model Matching Guide](./agent-model-matching.md)** - Model routing and customization details
- **[Team Mode Guide](./team-mode.md)** - Compatibility reference for lower-level parallel coordination
