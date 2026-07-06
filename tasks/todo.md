# Agent4 Graft Implementation Todo

- [x] Inspect current Agent4 resource bundle and loader seams.
- [x] Add `agent4` config schema and default-disabled command gating.
- [x] Add tests for Agent4 skill discovery when enabled.
- [x] Add tests for `ysclaw-agent4-patch` agent registration when enabled.
- [x] Wire Agent4 bundled skills into the skill context without changing default behavior.
- [x] Wire Agent4 patch agent into agent config without allowing broad OMO overrides to weaken defaults.
- [x] Run targeted tests and record verification notes.

## Review

- Implemented Agent4 as an opt-in `agent4` config surface. Defaults keep Agent4 disabled while preserving strict contract defaults.
- Bundled Agent4 commands, skills, JSON schemas, patch agent prompt, and deterministic helper tool under `packages/omo-opencode/src/features/ysclaw-agent4/`.
- Wired Agent4 commands behind `agent4.enabled && agent4.commands !== false`.
- Wired Agent4 skills behind `agent4.enabled && agent4.skills !== false`.
- Wired `ysclaw-agent4-patch` as a guarded primary agent behind `agent4.enabled`; broad `agents.ysclaw-agent4-patch.permission` overrides cannot replace the restrictive object permission defaults.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/`.

## Phase 3: Agent4 Bootstrap Injection

- [x] Add focused messages-transform tests for default-off Agent4 bootstrap behavior.
- [x] Add focused messages-transform tests for enabled Agent4 bootstrap injection.
- [x] Add bootstrap disable and same-session de-duplication coverage.
- [x] Implement a small Agent4 bootstrap helper under `features/ysclaw-agent4/runtime/`.
- [x] Wire the bootstrap helper into messages transform behind `agent4.enabled && agent4.bootstrap !== false`.
- [x] Run targeted tests, typecheck, and capture verification evidence.

## Phase 3 Review

- Implemented Agent4 bootstrap injection as a synthetic user turn for `ysclaw-agent4-patch` sessions only.
- Kept Agent4 default-off; ordinary sessions and `agent4.bootstrap=false` sessions do not receive bootstrap content.
- Bootstrap content is intentionally narrow: artifact chain, `.yuan-sheng/<change-name>/`, `.comet.yaml`, PatchPlan confirmation, regression evidence, and fail-closed rules.
- Added same-handler session de-duplication plus marker-based guard to avoid repeated bootstrap turns.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/` with targeted transform tests, package typecheck, and OpenCode QA common/server/SSE checks.

## Phase 4: Agent4 Tool Wrapper

- [x] Add focused tests for `validate root-cause-blueprint`.
- [x] Add focused tests for `plan`, `candidate`, and `package` output handling.
- [x] Add focused tests for workspace path rejection and schema failure reporting.
- [x] Implement `features/ysclaw-agent4/runtime/tool-runner.ts` without changing `ysclaw-agent4-tools.js`.
- [x] Run targeted tests, typecheck, JS syntax check, and capture verification evidence.

## Phase 4 Review

- Implemented `runYsclawAgent4Tool()` as a constrained wrapper around the bundled `ysclaw-agent4-tools.js`.
- Supported deterministic commands: `validate`, `plan`, `candidate`, `normalize-regression`, and `package`.
- Added workspace path enforcement before spawning the tool; paths outside the workspace return a structured failure.
- Captured `stdout`, `stderr`, `exitCode`, `success`, and normalized `outputText` for both stdout and output-file flows.
- Left the migrated JS tool unchanged to reduce migration risk.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/` with runner tests, package typecheck, JS syntax check, and OpenCode QA common/server/SSE checks.

## Phase 5: Comet State Adapter

- [x] Add focused tests for reading `openspec/changes/<name>/.comet.yaml`.
- [x] Add focused tests for canonical `.yuan-sheng/<change-name>/...` managed paths.
- [x] Add focused tests rejecting `.yuan-sheng/inbox` as `root_cause_blueprint`.
- [x] Implement `features/ysclaw-agent4/runtime/paths.ts`.
- [x] Implement read-only `features/ysclaw-agent4/runtime/comet-state.ts`.
- [x] Run targeted tests, typecheck, and capture verification evidence.

## Phase 5 Review

- Implemented read-only Comet state discovery for `openspec/changes/<name>/.comet.yaml`.
- Added canonical path helpers for Agent4 managed paths under `.yuan-sheng/<change-name>/...`.
- Validated `phase`, `design_doc`, `plan`, `root_cause_blueprint`, `verification_report`, `review_report`, and `agent5_package` into a typed state shape.
- Rejected `.yuan-sheng/inbox` as `root_cause_blueprint` and rejected managed paths pointing outside the active change scope.
- Kept this phase strictly read-only; no `.comet.yaml` mutation or transition wrapper was added.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/` with Comet state tests, package typecheck, and OpenCode QA common/server/SSE checks.

## Phase 6: Agent4 Hook Conflict Control

- [x] Add focused tests that Agent4 chat messages skip auto slash command and background notification injection.
- [x] Add focused tests that Agent4 session events skip todo continuation, Atlas idle continuation, auto slash event handling, and background notification forwarding.
- [x] Preserve safety hooks such as rules injection, stop continuation guard, and write-existing guard.
- [x] Keep non-Agent4 sessions unchanged.
- [x] Implement minimal Agent4 autonomy-gating helper.
- [x] Run targeted tests, typecheck, and capture verification evidence.

## Phase 6 Review

- Added an Agent4 hook policy helper that only activates when `agent4.enabled === true` and `agent4.disable_conflicting_autonomy_hooks !== false`.
- Suppressed chat-level autonomy hooks for `ysclaw-agent4-patch`: background notification injection and auto slash command expansion.
- Suppressed event-level autonomy hooks for Agent4 sessions: background notification forwarding, todo continuation enforcer, unstable agent babysitter, Atlas idle continuation, and auto slash event handling.
- Preserved safety and contract hooks including rules injector, stop continuation guard, write-existing-file guard, model/runtime fallback, keyword detection, tool guards, and output transforms.
- Confirmed non-Agent4 sessions still run the same autonomy hooks.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/` with hook gating tests, package typecheck, and OpenCode QA common/server/SSE checks.

## Phase 7: Triage Scout MVP

- [x] Add harness-neutral ForgeKit triage domain types: `WorkItem`, `IssueBundle`, `Subtask`, and `EvidenceRef`.
- [x] Add pure triage primitives for `repo_profile`, `issue_collect`, `issue_cluster`, and `task_bundle_create`.
- [x] Generate `.forgekit/work/<issue-id>/` handoff bundles with `brief.md`, `context.md`, `subtasks.jsonl`, `routing.md`, and `evidence/`.
- [x] Mark non-actionable issues as `needs-clarification`.
- [x] Route actionable issue subtasks to Reproducer, PatchBuilder, Verifier, and Reviewer.
- [x] Add Triage Scout prompt resources under `features/forgekit-triage/`.
- [x] Add a lightweight ForgeKit triage tool runner in the OpenCode adapter.
- [x] Add `packages/forgekit-core` to the workspace, lockfile, package typecheck chain, and `omo-opencode` dependencies.
- [x] Run targeted tests, typecheck, and OpenCode QA common/server/SSE checks with evidence.

## Phase 7 Review

- Added `packages/forgekit-core` as a harness-neutral package for open-source issue triage and task-bundle generation.
- Implemented deterministic issue collection, actionability classification, simple component clustering, OpenSpec preparation naming, and `.forgekit/work/<issue-id>/` bundle writing.
- Added `packages/omo-opencode/src/features/forgekit-triage/` with a Triage Scout prompt and resource helpers.
- Added `runForgeKitTriageTool()` as a lightweight wrapper exposing the Phase 7 tool names: `repo_profile`, `issue_collect`, `issue_cluster`, and `task_bundle_create`.
- Kept Phase 7 out of default runtime registration; it adds reusable primitives and resources without changing ordinary OMO sessions.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/` with targeted Triage Scout tests, package typechecks, and OpenCode QA common/server/SSE checks.

## Phase 8: Real OpenCode QA

- [x] Use the `opencode-qa` skill guidance for plugin-connected verification.
- [x] Run isolated OpenCode QA common self-check.
- [x] Run isolated OpenCode server smoke.
- [x] Run isolated OpenCode SSE self-test.
- [x] Probe current-source Agent4 config surface in an isolated project directory.
- [x] Prove Agent4 commands are visible when `agent4.enabled=true`.
- [x] Prove `ysclaw-agent4-patch` agent is visible and keeps restrictive permissions.
- [x] Prove Agent4 bootstrap injection through the messages transform.
- [x] Prove Agent4 deterministic tool wrapper can validate a real `root-cause-blueprint` fixture.
- [x] Prove ForgeKit Triage Scout wrapper can create `.forgekit/work/<issue-id>/` bundle material.
- [x] Prove real OpenCode DB session count is unchanged before/after the probe.
- [x] Write reviewer-readable Phase 8 evidence files.

## Phase 8 Review

- Added a Phase 8 isolated surface probe that exercises current source modules for Agent4 config, command/agent registration, bootstrap injection, tool validation, ForgeKit triage bundle creation, and DB pollution checks.
- Confirmed `ysclaw-agent4`, `comet`, and `comet-build` are visible when Agent4 is enabled.
- Confirmed `ysclaw-agent4-patch` registers as a primary agent with `edit=ask` and `websearch=deny`.
- Confirmed the messages transform injects `YSCLAW_AGENT4_BOOTSTRAP` and expands the Agent4 user turn to two messages.
- Confirmed `runYsclawAgent4Tool()` validates a schema-correct `root-cause-blueprint` fixture with exit code 0.
- Confirmed `runForgeKitTriageTool()` writes a task bundle whose routing includes `PatchBuilder`.
- Confirmed the real OpenCode session count stayed unchanged at `276` before and after the Phase 8 probe.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/`, including Phase 8 common/server/SSE OpenCode QA files and reviewer-readable evidence notes.

## Phase 9: Documentation & Migration Notes

- [x] Add a user-facing Agent4 / ForgeKit workflow guide.
- [x] Document how to enable `agent4.enabled` and the default-off behavior.
- [x] Document `/ysclaw-agent4`, `/comet`, `/comet-*`, `/ysclaw-patch-plan`, and `/ysclaw-build-patch` relationships.
- [x] Document `.yuan-sheng/<change-name>/` artifact protocol.
- [x] Document `openspec/changes/<change-name>/.comet.yaml` state protocol.
- [x] Document ForgeKit Triage Scout output under `.forgekit/work/<issue-id>/`.
- [x] Add Agent4 / ForgeKit troubleshooting notes.
- [x] Link the new docs from overview, configuration reference, and features reference.
- [x] Run targeted tests, package typechecks, and diff hygiene checks.

## Phase 9 Review

- Added `docs/guide/agent4-forgekit.md` with the opt-in Agent4 workflow, command map, runtime relationship, artifact protocol, Comet state protocol, Triage Scout bundle layout, and fail-closed rules.
- Added `docs/troubleshooting/agent4-forgekit.md` covering missing commands, missing skills, restart requirements, RootCauseBlueprint canonicalization, invalid inbox state, guarded patch-agent permissions, bootstrap behavior, and empty Triage Scout bundles.
- Updated `docs/guide/overview.md` with an Agent4 / ForgeKit mode section that points users to the full workflow guide.
- Updated `docs/reference/configuration.md` with the actual `agent4` schema fields and defaults.
- Updated `docs/reference/features.md` with the experimental Agent4 / ForgeKit feature summary.
- Kept `/comet` documented as the lifecycle entry and `/ysclaw-patch-plan` / `/ysclaw-build-patch` as focused helpers, not lifecycle replacements.
- Verification recorded in `.omo/evidence/20260704-agent4-graft/phase9-final-check.txt`: targeted Agent4 / ForgeKit tests passed with `78 pass, 0 fail`, `packages/forgekit-core` typecheck passed, `packages/omo-opencode` typecheck passed, markdown structure checks passed, and `git diff --check` passed.

## Phase 10: ForgeKit Visible Semantics

- [x] Add `forgekit` config facade that enables the same underlying structured workflow without requiring users to learn `agent4`.
- [x] Keep legacy `agent4` config compatible during the migration.
- [x] Add ForgeKit-facing command aliases for the open-source workflow:
  - [x] `/forgekit`
  - [x] `/issue-scout`
  - [x] `/spec-plan`
  - [x] `/patch-build`
  - [x] `/patch-verify`
  - [x] `/patch-review`
  - [x] `/change-archive`
  - [x] `/hotfix`
  - [x] `/tweak`
- [x] Keep existing `/ysclaw-agent4`, `/comet*`, `/ysclaw-patch-plan`, and `/ysclaw-build-patch` commands as compatibility aliases.
- [x] Add ForgeKit-facing patch agent alias while preserving the guarded `ysclaw-agent4-patch` implementation.
- [x] Rewrite public docs so ForgeKit is the primary product and workflow vocabulary.
- [x] Run targeted tests, typechecks, OpenCode-connected QA as needed, and diff hygiene checks.

## Phase 10 Review

- Added the `forgekit` config facade and regenerated the JSON schema so users can enable ForgeKit directly without learning the legacy `agent4` surface.
- Kept `agent4.enabled` as an explicit compatibility path, while `forgekit.enabled` now exposes only ForgeKit-facing command aliases by default.
- Added ForgeKit command aliases: `/forgekit`, `/issue-scout`, `/spec-plan`, `/patch-build`, `/patch-verify`, `/patch-review`, `/change-archive`, `/hotfix`, and `/tweak`.
- Added the visible `forgekit-patch-builder` patch-agent alias while preserving the guarded `ysclaw-agent4-patch` implementation.
- Rewrote primary docs around ForgeKit vocabulary with new `docs/guide/forgekit.md` and `docs/troubleshooting/forgekit.md`; old Agent4 guide/troubleshooting paths now act as compatibility notes.
- Updated overview and features docs so ForgeKit roles, commands, IssueScout, file-backed contracts, guardrails, and Workcells are the primary user-facing concepts.
- Tightened hook policy to reference `FORGEKIT_PATCH_AGENT_ID` instead of hardcoding the ForgeKit patch agent name.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase10-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase10-opencode-qa.txt`: schema generation passed, targeted tests passed with `217 pass, 0 fail`, package typechecks passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 11: IssueScout Productization

- [x] Inspect existing ForgeKit triage core, adapter runner, prompt resources, and command alias behavior.
- [x] Add a manifest-producing IssueScout run API that collects open issues, creates per-issue bundles, clusters work, and writes `.forgekit/work/manifest.json`.
- [x] Expose `issue_scout_run` through the ForgeKit triage adapter runner.
- [x] Change `/issue-scout` from a compatibility lifecycle alias into a ForgeKit-native triage command template.
- [x] Update IssueScout prompt resources to require the run-level manifest.
- [x] Run focused tests, typechecks, OpenCode-connected QA as needed, and diff hygiene checks.

## Phase 11 Review

- Added `runIssueScout()` in `packages/forgekit-core` to collect open issues, build per-issue bundles, cluster work, and write `.forgekit/work/manifest.json`.
- Added manifest types so downstream agents can read issue status, component, change name, recommended agents, and bundle paths from one stable file.
- Exposed `issue_scout_run` through `runForgeKitTriageTool()` for adapter-level deterministic execution.
- Replaced `/issue-scout`'s old compatibility lifecycle alias with a ForgeKit-native command template focused on issue collection, actionability classification, manifest output, and downstream role routing.
- Updated the Triage Scout prompt to require `.forgekit/work/manifest.json` and prefer `issue_scout_run` when available.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase11-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase11-opencode-qa.txt`: focused tests passed with `32 pass, 0 fail`, package typechecks passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 12: IssueScout Local Issue Sources

- [x] Add failing tests for importing local issue files from JSON arrays and JSONL streams.
- [x] Normalize GitHub-style local exports into ForgeKit `WorkItem` records.
- [x] Allow `runIssueScout()` to read issues from a local source file, while preserving inline issue input.
- [x] Expose `issue_source_load` through the ForgeKit triage adapter runner.
- [x] Update IssueScout prompts and docs to describe local issue-source imports.
- [x] Run focused tests, typechecks, OpenCode-connected QA as needed, and diff hygiene checks.

## Phase 12 Review

- Added `loadIssueSource()` in `packages/forgekit-core` for local `.json` issue arrays and `.jsonl` issue streams.
- Normalized GitHub-style local exports into ForgeKit `WorkItem` records, including `number`, `html_url`, `created_at`, `updated_at`, and label objects.
- Extended `runIssueScout()` so callers can provide either inline `issues` or an `issueSource` file input.
- Added `issue_source_load` to the ForgeKit triage adapter runner and covered local file import through adapter tests.
- Updated `/issue-scout`, Triage Scout prompt resources, ForgeKit guide, features reference, and troubleshooting docs to describe local issue-source imports.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase12-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase12-opencode-qa.txt`: focused tests passed with `35 pass, 0 fail`, package typechecks passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 13: ForgeKit Internal Naming Facades

- [x] Add ForgeKit-named resource and integration facades over the compatibility workflow bundle.
- [x] Preserve legacy Agent4 resource exports as compatibility aliases.
- [x] Switch runtime loader and skill-context imports to ForgeKit-named integration functions.
- [x] Rename internal agent-source collection fields from legacy Agent4 naming to ForgeKit workflow naming.
- [x] Keep user-visible compatibility commands and legacy config behavior unchanged.
- [x] Run focused tests, typechecks, OpenCode-connected QA as needed, and diff hygiene checks.

## Phase 13 Review

- Added `features/forgekit-workflow/` as the primary implementation-facing namespace for ForgeKit workflow resources, integration, bootstrap, and hook policy.
- Kept `features/ysclaw-agent4/` as a compatibility resource bundle and re-export shim for legacy imports.
- Switched active runtime imports in messages transform, chat-message hook gating, event hook dispatching, skill context, and agent source loading to ForgeKit-named seams.
- Renamed the internal agent-source collection field from `ysclawAgent4Agents` to `forgeKitWorkflowAgents`.
- Moved bootstrap and hook-policy implementation behind ForgeKit names while preserving legacy exported identifiers.
- Added ForgeKit patch-builder bootstrap coverage to prove `forgekit-patch-builder` receives the same operating contract as the legacy patch agent.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase13-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase13-opencode-qa.txt`: focused tests passed with `99 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 14: ForgeKit Protocol Naming Facade

- [x] Add ForgeKit protocol constants for compatibility-backed artifact and state paths.
- [x] Update bootstrap wording so ForgeKit protocol language is primary and legacy protocol names are only storage details.
- [x] Update public ForgeKit docs to describe `.yuan-sheng` and `.comet.yaml` as compatibility-backed storage paths.
- [x] Preserve the actual compatibility file paths and legacy command/config behavior.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 14 Review

- Added `features/forgekit-workflow/protocol.ts` to centralize ForgeKit-named constants for the compatibility-backed `.yuan-sheng` artifact root and `.comet.yaml` change-state file.
- Updated ForgeKit bootstrap wording so runtime instructions say `ForgeKit change-state file` and compatibility storage, rather than exposing old protocol names as the primary concept.
- Added `protocol.test.ts` and tightened messages-transform bootstrap assertions around ForgeKit protocol text, compatibility storage labels, and absence of old operational-contract wording.
- Reframed `docs/guide/forgekit.md`, `docs/reference/features.md`, and `docs/troubleshooting/forgekit.md` so `.yuan-sheng` and `.comet.yaml` are described as stable compatibility storage formats.
- Preserved actual compatibility file paths, legacy config behavior, and compatibility command behavior.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase14-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase14-opencode-qa.txt`: focused tests passed with `49 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 15: ForgeKit Command Facade

- [x] Add a ForgeKit workflow command facade over compatibility command resources.
- [x] Route builtin command loading through the ForgeKit workflow facade instead of importing compatibility resources directly.
- [x] Rename command tests around ForgeKit compatibility semantics while preserving legacy command behavior.
- [x] Keep `agent4` config and old slash commands as compatibility-only surfaces.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 15 Review

- Added `features/forgekit-workflow/commands.ts` as the ForgeKit-named facade for workflow command loading.
- Routed builtin command registration through `loadForgeKitWorkflowCommands()` and `loadForgeKitCompatibilityCommands()` instead of importing the compatibility command bundle directly.
- Reworded command-loading tests around ForgeKit compatibility semantics while preserving `agent4` config and legacy slash-command behavior.
- Confirmed `forgekit.enabled=true` still exposes only ForgeKit-facing aliases, while `agent4.enabled=true` remains the explicit compatibility path for old commands.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase15-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase15-opencode-qa.txt`: focused tests passed with `42 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 16: Command Option Naming Cleanup

- [x] Rename builtin command loader options from legacy Agent4 naming to ForgeKit workflow and compatibility naming.
- [x] Rename command config helper functions around ForgeKit compatibility semantics while preserving `agent4` config compatibility.
- [x] Update command config tests to assert ForgeKit-named loader options.
- [x] Preserve current command behavior for `forgekit.enabled=true` and `agent4.enabled=true`.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 16 Review

- Renamed builtin command loader options from `agent4Enabled` / `forgekitEnabled` to `forgeKitCompatibilityCommandsEnabled` / `forgeKitWorkflowCommandsEnabled`.
- Renamed the command config helper to `areForgeKitCompatibilityCommandsEnabled()` while preserving the legacy `agent4` config field as the compatibility trigger.
- Updated command config tests to assert ForgeKit-named loader options instead of Agent4-named implementation flags.
- Preserved current command behavior: `forgekit.enabled=true` exposes ForgeKit-facing commands, and `agent4.enabled=true` remains the explicit compatibility path for old slash commands.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase16-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase16-opencode-qa.txt`: focused tests passed with `42 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 17: Runtime Compatibility Alias Isolation

- [x] Remove legacy Agent4 alias exports from ForgeKit runtime implementation files.
- [x] Keep legacy runtime aliases available from the `ysclaw-agent4` compatibility shim paths.
- [x] Add compatibility-shim tests so old imports remain supported.
- [x] Preserve bootstrap and hook-policy behavior for ForgeKit and compatibility patch-agent sessions.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 17 Review

- Removed legacy Agent4 alias exports from `features/forgekit-workflow/runtime/bootstrap.ts` and `features/forgekit-workflow/runtime/hook-policy.ts`.
- Kept the old runtime aliases available through `features/ysclaw-agent4/runtime/bootstrap.ts` and `features/ysclaw-agent4/runtime/hook-policy.ts`.
- Added `features/ysclaw-agent4/runtime/compatibility-shims.test.ts` to prove legacy imports still resolve to the ForgeKit runtime implementation.
- Preserved bootstrap injection and autonomy hook suppression behavior for both `forgekit-patch-builder` and the compatibility patch-agent session path.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase17-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase17-opencode-qa.txt`: focused tests passed with `64 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 18: Bootstrap Compatibility Marker Isolation

- [x] Remove the remaining legacy bootstrap marker export from ForgeKit runtime implementation files.
- [x] Keep the legacy bootstrap marker available through the `ysclaw-agent4` compatibility shim.
- [x] Preserve old injected-message de-duplication for sessions that already contain legacy bootstrap text.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 18 Review

- Removed the `YSCLAW_AGENT4_BOOTSTRAP_MARKER` export from `features/forgekit-workflow/runtime/bootstrap.ts`.
- Kept legacy bootstrap marker compatibility available through `features/ysclaw-agent4/runtime/bootstrap.ts`.
- Preserved old injected-message de-duplication with a private `LEGACY_BOOTSTRAP_MARKER` constant inside the ForgeKit runtime implementation.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase18-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase18-opencode-qa.txt`: focused tests passed with `26 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 19: ForgeKit Test Naming Cleanup

- [x] Rename Agent4-centered test descriptions to ForgeKit workflow / compatibility language.
- [x] Rename local test helpers so new tests read through ForgeKit semantics while keeping legacy config coverage explicit.
- [x] Preserve legacy command, skill, agent id, and config behavior assertions.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 19 Review

- Reworded chat-message, event-dispatcher, messages-transform, agent-config, and skill-context test names around ForgeKit workflow / compatibility semantics.
- Renamed the local messages-transform helper from `makeAgent4Config()` to `makeForgeKitCompatibilityConfig()` while still explicitly covering the legacy `agent4` config path.
- Preserved assertions for legacy command names, skill names, compatibility agent ids, and `agent4` config behavior.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase19-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase19-opencode-qa.txt`: focused tests passed with `97 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 20: ForgeKit Facade Import Cleanup

- [x] Reduce legacy symbol imports inside ForgeKit facade files where a ForgeKit-named adapter can own the compatibility mapping.
- [x] Keep compatibility resource ids, command names, storage paths, and legacy config triggers stable.
- [x] Add or update tests that prove ForgeKit-facing exports remain stable while compatibility resources stay reachable.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 20 Review

- Added `features/forgekit-workflow/compatibility-assets.ts` to isolate compatibility-backed resource and command mappings behind ForgeKit-named exports.
- Routed `resources.ts` and `commands.ts` through the compatibility-assets adapter so the ForgeKit facade files no longer directly import old resource symbols or command loaders.
- Preserved legacy compatibility asset ids, command names, lifecycle commands, skill names, schema names, and storage paths.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase20-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase20-opencode-qa.txt`: focused tests passed with `22 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 21: Integration Compatibility Alias Isolation

- [x] Remove legacy integration alias exports from ForgeKit workflow implementation files.
- [x] Keep legacy integration aliases available through the `ysclaw-agent4` compatibility shim.
- [x] Verify ForgeKit integration tests and compatibility shim imports still typecheck.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 21 Review

- Removed `isYsclawAgent4*` and `loadYsclawAgent4AgentSource` alias exports from `features/forgekit-workflow/integration.ts`.
- Kept the legacy integration aliases available through `features/ysclaw-agent4/integration.ts`.
- Added `features/ysclaw-agent4/integration.test.ts` to prove the compatibility shim still points at the ForgeKit workflow integration functions.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase21-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase21-opencode-qa.txt`: focused tests passed with `41 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 22: ForgeKit Native Resource Ownership

- [x] Move ForgeKit-native agent id and command alias constants out of compatibility resource modules.
- [x] Move ForgeKit workflow command loading into the ForgeKit workflow command facade.
- [x] Keep legacy compatibility command loading and compatibility resource exports stable.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 22 Review

- Added `features/forgekit-workflow/native-resources.ts` as the ForgeKit-owned home for native agent ids and workflow command aliases.
- Moved ForgeKit workflow command loading into `features/forgekit-workflow/commands.ts` so the compatibility command module only loads legacy commands.
- Kept legacy compatibility exports stable from `features/ysclaw-agent4/resources.ts` through the ForgeKit native resource module.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase22-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase22-opencode-qa.txt`: focused tests passed with `24 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 23: ForgeKit Config Schema Ownership

- [x] Make `ForgeKitConfigSchema` the primary schema definition for workflow settings.
- [x] Convert `Agent4ConfigSchema` into a compatibility alias over the ForgeKit schema.
- [x] Reword schema comments and tests around ForgeKit workflow / compatibility semantics.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 23 Review

- Moved the workflow settings schema definition into `config/schema/forgekit.ts`.
- Converted `config/schema/agent4.ts` into a compatibility alias over the ForgeKit schema and type.
- Reworded config comments and schema tests so ForgeKit workflow semantics are primary and `agent4` is explicit compatibility behavior.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase23-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase23-opencode-qa.txt`: focused tests passed with `161 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 24: Compatibility Identifier Centralization

- [x] Replace scattered compatibility agent id and command target literals in ForgeKit implementation files with named constants.
- [x] Keep old compatibility ids and command target names unchanged for behavior.
- [x] Update tests to assert the constants rather than repeating legacy literals where practical.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 24 Review

- Added `FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID` and `FORGEKIT_COMPATIBILITY_COMMAND_TARGETS` to `features/forgekit-workflow/native-resources.ts`.
- Routed ForgeKit command construction through those constants instead of hardcoded compatibility agent and command target strings.
- Updated ForgeKit resource and integration tests to assert through compatibility constants where practical.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase24-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase24-opencode-qa.txt`: focused tests passed with `78 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 25: Test Fixture Compatibility Constant Cleanup

- [x] Replace compatibility patch-agent and command target literals in plugin / handler tests with ForgeKit constants.
- [x] Rename test-only session and message ids away from old Agent4 wording where behavior does not require exact ids.
- [x] Keep assertions that intentionally prove old compatibility names still work.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 25 Review

- Replaced plugin and handler test fixture literals for compatibility patch-agent ids and lifecycle command targets with ForgeKit workflow constants.
- Renamed test-only message and session ids in messages-transform coverage away from old Agent4 wording.
- Preserved intentional assertions that prove old compatibility command names, skill names, and ids still work.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase25-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase25-opencode-qa.txt`: focused tests passed with `109 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 26: ForgeKit Compatibility Test File Rename

- [x] Rename the event dispatcher compatibility test file away from the old Agent4 filename.
- [x] Keep the ForgeKit compatibility gating test behavior unchanged.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 26 Review

- Renamed `plugin/event-hook-dispatcher.agent4.test.ts` to `plugin/event-hook-dispatcher.forgekit-compat.test.ts`.
- Preserved the ForgeKit compatibility gating assertions and removed old test-only session / agent fixture literals from that file.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase26-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase26-opencode-qa.txt`: focused tests passed with `58 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 27: Skill Context Compatibility Constant Cleanup

- [x] Replace compatibility skill and lifecycle command literals in skill-context tests with ForgeKit resource constants.
- [x] Keep intentional compatibility assertions for old skill names and descriptions.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 27 Review

- Added `FORGEKIT_COMPATIBILITY_SKILL_TARGETS` to centralize legacy skill and lifecycle skill names that ForgeKit still exposes for compatibility.
- Updated `plugin/skill-context.test.ts` to assert compatibility skill exposure through ForgeKit resource constants.
- Preserved explicit compatibility assertions for old skill names and descriptions.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase27-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase27-opencode-qa.txt`: focused tests passed with `29 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 28: ForgeKit Compatibility Config Adapter

- [x] Add a ForgeKit workflow config adapter that owns legacy compatibility fallback reads.
- [x] Route integration, bootstrap, and hook-policy config checks through the adapter.
- [x] Preserve `forgekit` primary behavior and `agent4` compatibility behavior.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 28 Review

- Added `features/forgekit-workflow/config.ts` as the ForgeKit workflow config adapter for compatibility fallback reads.
- Routed integration, bootstrap injection, and autonomy hook-policy checks through the adapter.
- Preserved primary `forgekit` behavior and legacy `agent4` compatibility behavior, including artifact root fallback.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase28-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase28-opencode-qa.txt`: focused tests passed with `60 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 29: Remaining ForgeKit Implementation Residual Audit

- [x] Scan remaining non-compat implementation surfaces for Agent4 / Comet / ysclaw naming.
- [x] Classify residuals as required compatibility facts, test-only compatibility assertions, or actionable implementation cleanup.
- [x] Apply the next lowest-risk cleanup if one remains.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 29 Review

- Audited remaining ForgeKit implementation residuals and kept required compatibility facts isolated in resource/config adapter surfaces.
- Added command-related helpers to `features/forgekit-workflow/config.ts` so command config handling no longer reads legacy workflow config directly.
- Routed `plugin-handlers/command-config-handler.ts` through the ForgeKit workflow config adapter for both ForgeKit-facing and compatibility command gates.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase29-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase29-opencode-qa.txt`: focused tests passed with `47 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 30: Compatibility Assets Alias Cleanup

- [x] Alias legacy resource imports inside ForgeKit compatibility-assets to ForgeKit compatibility names.
- [x] Keep compatibility asset values, paths, and command loading behavior unchanged.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 30 Review

- Aliased legacy resource imports inside `features/forgekit-workflow/compatibility-assets.ts` to ForgeKit compatibility-facing names.
- Kept compatibility asset values, paths, command loading, skills, schemas, and lifecycle command behavior unchanged.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase30-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase30-opencode-qa.txt`: focused tests passed with `30 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 31: Residual Compatibility Boundary Review

- [x] Scan current ForgeKit / plugin implementation surfaces for remaining old naming traces.
- [x] Separate intentional compatibility literals from actionable implementation cleanup.
- [x] Apply the next safe cleanup only if it reduces user-visible or implementation-level legacy naming.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 31 Review

- Re-scanned ForgeKit workflow, plugin, plugin-handler, builtin-command, and config surfaces for Agent4 / Comet / ysclaw residual naming.
- Classified remaining hits as compatibility facts: old command targets, skill targets, compatibility config key, compatibility storage filenames, and legacy test assertions.
- Tightened `features/forgekit-workflow/config.ts` so direct `agent4` compatibility reads are isolated behind local ForgeKit config adapter helpers instead of repeated through implementation logic.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase31-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase31-opencode-qa.txt`: focused tests passed with `88 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 32: ForgeKit Planning Docs Rename

- [x] Rename early Agent4 adaptation docs under `forge-kit/docs` to ForgeKit-native filenames.
- [x] Rewrite the design document so ForgeKit workflow terminology is primary.
- [x] Rewrite the implementation plan so old identifiers are documented only as compatibility boundaries.
- [x] Run documentation residual scan and diff hygiene checks.

## Phase 32 Review

- Renamed `forge-kit/docs/agent4-adaptation-design.md` to `forge-kit/docs/forgekit-workflow-design.md`.
- Renamed `forge-kit/docs/agent4-adaptation-implementation-plan.md` to `forge-kit/docs/forgekit-implementation-plan.md`.
- Rewrote both documents around ForgeKit workflow concepts: issue scouting, patch planning, patch building, verification, review, archive, state files, and artifact roots.
- Preserved old `agent4`, `ysclaw-agent4`, `comet-*`, `.comet.yaml`, and `.yuan-sheng/.../agent*` names only as explicit compatibility facts.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase32-doc-check.txt`: ForgeKit docs were renamed, old filename references only remain in task history, residual legacy terms are compatibility-boundary references, and `git diff --check` passed.

## Phase 33: ForgeKit Guide Alias Cleanup

- [x] Scan guide and troubleshooting docs for legacy ForgeKit alias files.
- [x] Remove legacy `agent4-forgekit` compatibility alias pages after confirming no live docs link to them.
- [x] Run documentation reference scan and diff hygiene checks.

## Phase 33 Review

- Removed `docs/guide/agent4-forgekit.md` and `docs/troubleshooting/agent4-forgekit.md`.
- Kept the primary docs at `docs/guide/forgekit.md` and `docs/troubleshooting/forgekit.md`.
- Confirmed `agent4-forgekit` references only remain in historical task log entries.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase33-doc-alias-check.txt`: only primary ForgeKit docs remain, no live `agent4-forgekit` references exist outside task history, primary ForgeKit doc links resolve by scan, and `git diff --check` passed.

## Phase 34: Compatibility Resource Facade Isolation

- [x] Inspect ForgeKit compatibility asset imports for direct legacy resource symbol exposure.
- [x] Add a neutral compatibility resource facade inside the compatibility bundle.
- [x] Route ForgeKit workflow compatibility-assets through the neutral facade.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 34 Review

- Added `features/ysclaw-agent4/compatibility-resources.ts` as the compatibility bundle-owned facade for command names, skill names, schema names, resource paths, and command loading.
- Updated `features/forgekit-workflow/compatibility-assets.ts` to import only neutral compatibility symbols from that facade.
- Confirmed ForgeKit implementation surfaces no longer import `YSCLAW_AGENT4`, `getYsclawAgent4*`, or `loadYsclawAgent4*` symbols directly; the remaining `YSCLAW_AGENT4_BOOTSTRAP` hit is the legacy de-duplication marker retained in bootstrap runtime.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase34-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase34-opencode-qa.txt`: focused tests passed with `32 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 35: Native Resource Compatibility Literal Cleanup

- [x] Inspect ForgeKit native resource compatibility constant usage.
- [x] Move compatibility command, skill, schema, and patch-agent literals into the compatibility bundle.
- [x] Keep existing ForgeKit resource exports stable for current callers and tests.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 35 Review

- Added `features/ysclaw-agent4/compatibility-identifiers.ts` as the compatibility bundle-owned home for old command names, skill names, schema names, lifecycle targets, and patch-agent id.
- Updated `features/ysclaw-agent4/resources.ts` and `features/ysclaw-agent4/compatibility-resources.ts` to read compatibility identifiers from the new boundary.
- Updated `features/forgekit-workflow/native-resources.ts` so ForgeKit-native constants reference compatibility identifiers rather than carrying old `ysclaw` / `comet` literals directly.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase35-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase35-opencode-qa.txt`: focused tests passed with `88 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 36: ForgeKit Compatibility Schema Facade

- [x] Inspect config schema usage for legacy compatibility naming.
- [x] Add a ForgeKit compatibility schema facade for the legacy `agent4` config field.
- [x] Route the main config schema through ForgeKit compatibility naming while preserving old exports.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 36 Review

- Added `config/schema/forgekit-compatibility.ts` as the ForgeKit-named schema facade for compatibility workflow settings.
- Updated `config/schema/oh-my-opencode-config.ts` so the legacy `agent4` field is parsed through `ForgeKitCompatibilityConfigSchema` instead of importing `Agent4ConfigSchema` directly.
- Kept `config/schema/agent4.ts` as a compatibility alias exporting `Agent4ConfigSchema` and `Agent4Config` for existing imports.
- Exported `ForgeKitCompatibilityConfig` through the config index so new callers can avoid Agent4-named types.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase36-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase36-opencode-qa.txt`: focused tests passed with `157 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 37: Primary Config Export Cleanup

- [x] Inspect usage of `Agent4Config` from the primary config index.
- [x] Remove `Agent4Config` from `config/index.ts` so new consumers use `ForgeKitCompatibilityConfig`.
- [x] Keep `config/schema/agent4.ts` as the legacy schema barrel compatibility export.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 37 Review

- Confirmed no implementation imports depended on `Agent4Config` from `config/index.ts`.
- Removed `Agent4Config` from the primary config type export list while preserving the compatibility type in `config/schema/agent4.ts`.
- Kept `ForgeKitCompatibilityConfig` as the ForgeKit-named public type for compatibility workflow settings.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase37-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase37-opencode-qa.txt`: focused tests passed with `125 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 38: ForgeKit Compatibility Import Boundary

- [x] Inspect ForgeKit workflow files for direct imports from the legacy compatibility resource bundle.
- [x] Add ForgeKit-local boundary modules for compatibility identifiers and compatibility resource access.
- [x] Route `native-resources.ts` and `compatibility-assets.ts` through those boundary modules.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 38 Review

- Added `features/forgekit-workflow/compatibility-identifiers.ts` and `features/forgekit-workflow/compatibility-resource-boundary.ts` as the only ForgeKit-local files that import from `features/ysclaw-agent4`.
- Updated `features/forgekit-workflow/native-resources.ts` and `features/forgekit-workflow/compatibility-assets.ts` so implementation files consume ForgeKit-local boundaries instead of directly importing legacy compatibility bundle modules.
- Confirmed direct `../ysclaw-agent4` imports inside `forgekit-workflow` are now concentrated in the two boundary files.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase38-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase38-opencode-qa.txt`: focused tests passed with `32 pass, 0 fail`, package typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 39: Residual Compatibility Boundary Audit

- [x] Scan remaining ForgeKit, config, plugin, and plugin-handler surfaces for old naming traces.
- [x] Classify residuals into compatibility boundaries, compatibility storage facts, compatibility config fields, and compatibility tests.
- [x] Confirm no additional low-risk implementation rename remains without breaking legacy config, commands, skills, state files, or public compatibility aliases.
- [x] Run final boundary audit and diff hygiene checks.

## Phase 39 Review

- Confirmed remaining non-test hits are intentional compatibility facts: `agent4` config fallback, `.comet.yaml` compatibility state file, legacy bootstrap de-duplication marker, compatibility schema alias, and ForgeKit-local boundary modules importing the legacy resource bundle.
- Confirmed test hits intentionally assert old config keys, command ids, skill names, bootstrap exclusions, and compatibility protocol paths.
- No additional code cleanup was applied in this phase because the next removals would break compatibility surfaces that earlier phases deliberately preserved.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase39-boundary-audit.txt`: residual implementation hits were classified, direct legacy imports are isolated to boundary files, non-test residuals are compatibility facts, and `git diff --check` passed.

## Phase 40: IssueScout Repository TODO Source

- [x] Add a harness-neutral repository TODO/FIXME scanner for unresolved local work signals.
- [x] Normalize scanned TODO/FIXME entries into ForgeKit `WorkItem` records.
- [x] Wire TODO source scanning into `runIssueScout()` and the ForgeKit triage tool runner.
- [x] Update IssueScout prompt/docs so the exploration workflow includes local TODO inputs.
- [x] Run focused tests, typecheck, OpenCode-connected QA, and diff hygiene checks.

## Phase 40 Review

- Added `scanTodoSource()` to `packages/forgekit-core` so IssueScout can mine local repository `TODO` / `FIXME` comments into open ForgeKit `WorkItem` records with file-and-line evidence.
- Extended `runIssueScout()` to combine inline issues, JSON/JSONL issue exports, and local TODO/FIXME scans in one manifest-producing run.
- Added `todo_source_scan` to the ForgeKit triage adapter runner and covered it with adapter tests.
- Updated the Triage Scout prompt, ForgeKit guide, and implementation plan so local TODO/FIXME scanning is now part of the ForgeKit exploration workflow.
- Verification recorded under `.omo/evidence/20260704-agent4-graft/phase40-final-check.txt` and `.omo/evidence/20260704-agent4-graft/phase40-opencode-qa.txt`: focused tests passed with `18 pass, 0 fail`, ForgeKit core typecheck passed, OMO OpenCode typecheck passed, `git diff --check` passed, and OpenCode QA common/server/SSE checks passed.

## Phase 41: ForgeKit README Rewrite

- [x] Replace the legacy oh-my-openagent README with a ForgeKit-first project entry.
- [x] Explain ForgeKit positioning, lifecycle, commands, IssueScout, compatibility boundaries, and install path.
- [x] Keep legacy package/runtime naming only where needed for install and compatibility accuracy.
- [x] Run README structure checks and diff hygiene.

## Phase 41 Review

- Replaced the legacy marketing-heavy README with a ForgeKit-first project entry focused on open-source maintenance workflow, IssueScout, commands, architecture, file-backed protocol, fail-closed rules, and migration boundaries.
- Kept `oh-my-openagent`, `oh-my-opencode`, `lazycodex-ai`, `.yuan-sheng`, and `.comet.yaml` references only where needed for install, package transition, or compatibility accuracy.
- Verified README heading structure, local documentation links, absence of old marketing residue, and whitespace hygiene with `git diff --check`.

## Phase 42: README Usage Guide And Diagrams

- [x] Add a practical Quick Start and usage guide to the ForgeKit README.
- [x] Add lifecycle, IssueScout, architecture, and compatibility-boundary Mermaid diagrams.
- [x] Keep README concise while making first-use flows concrete.
- [x] Run README structure, link, Mermaid fence, and diff hygiene checks.

## Phase 42 Review

- Expanded the ForgeKit README with a practical Quick Start, first-use flow, command examples, and step-by-step usage guide from discovery through archive.
- Added Mermaid diagrams for the lifecycle, IssueScout normalization/routing, adapter architecture, TODO-to-patch flow, file-backed protocol, and compatibility boundary.
- Verified README heading structure, local links, Mermaid fence balance, old marketing residue scan, and whitespace hygiene with `git diff --check`.

## Phase 43: Bilingual README Switch

- [x] Add language switch links to the English ForgeKit README.
- [x] Replace the legacy Chinese README with a ForgeKit-first Chinese version.
- [x] Keep English and Chinese README structures aligned.
- [x] Run README link, Mermaid fence, legacy residue, and diff hygiene checks.

## Phase 43 Review

- Added language switch links at the top of both `README.md` and `README.zh-cn.md`.
- Replaced the legacy Chinese README with a ForgeKit-first Chinese version aligned to the English README structure, including Quick Start, usage guide, commands, IssueScout, architecture, diagrams, protocol, and compatibility notes.
- Verified both READMEs have resolving local links, six Mermaid diagrams, balanced fenced code blocks, no old marketing residue, and clean diff hygiene.

## Phase 44: README Diagram Polish

- [x] Restyle README Mermaid diagrams with clearer grouping, semantic colors, and concise labels.
- [x] Keep English and Chinese README diagrams structurally aligned.
- [x] Validate Mermaid fences, local links, old marketing residue, and diff hygiene.

## Phase 44 Review

- Restyled all six README Mermaid diagrams using clearer grouping, semantic colors, concise labels, and visual hierarchy inspired by the available technical diagram skill.
- Kept English and Chinese README diagrams structurally aligned across lifecycle, IssueScout, architecture, TODO-to-patch sequence, file-backed protocol, and compatibility boundary visuals.
- Verified both READMEs still have six Mermaid blocks, balanced fenced code blocks, resolving local links, no old marketing residue, and clean diff hygiene.
