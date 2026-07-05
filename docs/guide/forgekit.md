# ForgeKit Workflow

ForgeKit is the open-source software development workflow layer. It turns repository issues, bug reports, CI failures, and maintainer requests into a structured change lifecycle:

```text
Issue -> WorkItem -> Spec -> PatchPlan -> PatchCandidate -> Regression Evidence -> Review -> Archive
```

ForgeKit is opt-in and disabled by default. Enabling it exposes ForgeKit-facing commands, roles, skills, bootstrap guidance, and the guarded `forgekit-patch-builder` agent.

## Enable ForgeKit

Add this to `.opencode/oh-my-openagent.jsonc` or your user config:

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

Restart OpenCode after changing this setting. Commands, skills, and agents are registered during plugin startup, so an already-running session will not see the new ForgeKit surface until restart.

## Workflow Commands

| ForgeKit Entry | Purpose |
| --- | --- |
| `/forgekit` | Main structured development entry. Opens the ForgeKit patch workflow using `forgekit-patch-builder`. |
| `/issue-scout` | Start from an unresolved issue or maintainer request and create handoff material for a change. |
| `/spec-plan` | Produce design/spec artifacts and handoff context before implementation. |
| `/patch-build` | Build according to the confirmed spec and PatchPlan. |
| `/patch-verify` | Verify implementation artifacts, test evidence, and branch state. |
| `/patch-review` | Run independent patch review before archive. |
| `/change-archive` | Archive an approved and verified change. |
| `/hotfix` | Preset path for focused bug fixes that do not need full design exploration. |
| `/tweak` | Preset path for small non-bug edits such as docs, prompt, or config tweaks. |

Compatibility command names remain available for migration and diagnostics when the compatibility config is enabled. New workflows should use the ForgeKit entries above.

## ForgeKit Roles

ForgeKit names the workflow around open-source maintenance roles:

| ForgeKit Role | Backing Capability | Responsibility |
| --- | --- | --- |
| `Maintainer` | orchestration runtime | Owns the request, chooses the next stage, and keeps work moving. |
| `IssueScout` | ForgeKit triage primitives | Collects unresolved issues and creates handoff bundles. |
| `RepoScout` | repository exploration tools | Maps relevant code, files, logs, and impact surface. |
| `SpecPlanner` | OpenSpec lifecycle skills | Converts a request into a change spec and implementation plan. |
| `PatchBuilder` | `forgekit-patch-builder` | Implements only after the PatchPlan is confirmed. |
| `Verifier` | regression normalizer and test evidence flow | Runs targeted verification and records proof. |
| `Reviewer` | independent review phase | Checks patch quality, evidence, and readiness to archive. |
| `Archivist` | archive phase | Syncs final state and marks the change complete. |

## Runtime Relationship

ForgeKit changes the user-facing workflow contract, not the underlying runtime primitives.

- Users should think in ForgeKit roles and lifecycle stages.
- The runtime still reuses existing config loading, command loading, skill loading, hooks, MCPs, LSP, background execution, and safety guards.
- The ForgeKit patch agent is `forgekit-patch-builder`; it is registered when `forgekit.enabled=true`.
- ForgeKit sessions suppress selected autonomy hooks that could skip phase gates, while preserving safety hooks such as tool guards, rules injection, write protections, output transforms, and fallback handling.
- ForgeKit permissions are intentionally restrictive. Broad scalar permission overrides are not allowed to weaken patch-builder defaults.

## File-Backed Protocol

ForgeKit treats files as the source of truth. Chat history can explain decisions, but it is not authoritative state.

Primary machine artifacts currently use a compatibility-backed storage root:

```text
.yuan-sheng/<change-name>/
```

ForgeKit names the logical chain as RootCauseBlueprint, PatchPlan, PatchCandidate, PatchRegressionResult, and VerifiedPatchPackage. The compatibility storage paths are:

```text
.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
.yuan-sheng/<change-name>/agent4/patch-plan.json
.yuan-sheng/<change-name>/agent4/patch.diff
.yuan-sheng/<change-name>/agent4/patch-candidate.json
.yuan-sheng/<change-name>/agent4/patch-regression-result.json
.yuan-sheng/<change-name>/agent5/patch.diff
.yuan-sheng/<change-name>/agent5/verified-patch-package.json
.yuan-sheng/<change-name>/reports/test-report.md
.yuan-sheng/<change-name>/reports/development-summary.md
.yuan-sheng/<change-name>/reviews/opencode-patch-review.md
.yuan-sheng/<change-name>/reviews/opencode-patch-review.json
```

`.yuan-sheng/inbox/` is only an intake location. Before downstream ForgeKit work, the RootCauseBlueprint must be validated and copied to the change-scoped ForgeKit artifact path:

```text
.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
```

## Change State

ForgeKit reads the active change state from the current compatibility state file:

```text
openspec/changes/<change-name>/.comet.yaml
```

ForgeKit reads these fields when present:

- `phase`
- `design_doc`
- `plan`
- `root_cause_blueprint`
- `verification_report`
- `review_report`
- `agent5_package`

The `.comet.yaml` filename is a compatibility storage format, not the user-facing workflow name. The runtime adapter reads and validates state; it does not replace the lifecycle scripts responsible for phase transitions and archive behavior.

## IssueScout

ForgeKit includes a harness-neutral issue triage layer. IssueScout can turn unresolved issues into development handoff bundles.

The core package provides:

- `repo_profile`
- `issue_source_load`
- `todo_source_scan`
- `issue_collect`
- `issue_cluster`
- `task_bundle_create`
- `issue_scout_run`

IssueScout can read inline issue objects, local issue exports, or repository TODO/FIXME comments. Local imports support JSON arrays and JSONL streams. GitHub-style fields such as `number`, `html_url`, `created_at`, `updated_at`, and label objects are normalized into ForgeKit `WorkItem` records. Repository TODO scans normalize comments such as `TODO(cli): handle config fallback` into open `WorkItem` records with file-and-line evidence.

Task bundles are written to:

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

Actionable issues are routed to `Reproducer`, `PatchBuilder`, `Verifier`, and `Reviewer`. Issues without enough implementation detail are marked `needs-clarification`.

## Fail-Closed Rules

ForgeKit work should stop instead of guessing when a contract is missing or inconsistent:

- RootCauseBlueprint is missing or fails schema validation.
- ForgeKit change-state `root_cause_blueprint` points at `.yuan-sheng/inbox/`.
- PatchPlan has not been confirmed before code edits.
- PatchCandidate is not backed by a real `git diff`.
- PatchRegressionResult is missing or does not match the current patch.
- VerifiedPatchPackage contains mismatched upstream object IDs.
- Regression commands are unsafe.
- Patch-builder permissions are widened beyond the guarded defaults.

See [ForgeKit Troubleshooting](../troubleshooting/forgekit.md) for common failure modes.
