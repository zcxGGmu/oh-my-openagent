# ForgeKit Troubleshooting

This page covers the opt-in ForgeKit workflow layer.

## `/forgekit` Or ForgeKit Commands Are Missing

Check the active config:

```jsonc
{
  "forgekit": {
    "enabled": true,
    "commands": true
  }
}
```

Then restart OpenCode. ForgeKit commands are loaded during plugin startup. If `forgekit.enabled` is missing or false, none of the ForgeKit commands, skills, or the `forgekit-patch-builder` agent are registered.

## Commands Exist But Skills Are Missing

Commands and skills have separate gates. Use:

```jsonc
{
  "forgekit": {
    "enabled": true,
    "commands": true,
    "skills": true
  }
}
```

Restart OpenCode after updating the config. If commands are visible but a lifecycle skill cannot be loaded, confirm `forgekit.skills` is not false and that the running session was started after the config change.

## Lifecycle Skill Not Found

ForgeKit currently reuses bundled lifecycle skills from the structured workflow compatibility layer and registers them when `forgekit.enabled=true` and `forgekit.skills!==false`.

Use this sequence:

1. Enable `forgekit.enabled`.
2. Leave `forgekit.skills` unset or set it to `true`.
3. Restart OpenCode.
4. Start a new session and call `/forgekit` or a stage command such as `/spec-plan`.

Do not treat compatibility commands as independent bypasses. They depend on the same ForgeKit artifact/state protocol.

## RootCauseBlueprint Is Missing

ForgeKit patch planning requires a validated RootCauseBlueprint. The current compatibility artifact path is:

```text
.yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
```

If the only copy is in `.yuan-sheng/inbox/`, validate it first and then canonicalize it into the active change path. The runtime intentionally rejects `.yuan-sheng/inbox/root-cause-blueprint.json` as the final `root_cause_blueprint` fact in the ForgeKit change-state file.

## Change State Points To Inbox

This is invalid:

```yaml
root_cause_blueprint: .yuan-sheng/inbox/root-cause-blueprint.json
```

Use a change-scoped path instead:

```yaml
root_cause_blueprint: .yuan-sheng/<change-name>/agent3/root-cause-blueprint.json
```

The inbox is an intake location, not a stable handoff location. Downstream ForgeKit phases need the change name encoded in the path so PatchPlan, PatchCandidate, regression evidence, and VerifiedPatchPackage can be checked against the same change.

## Patch Builder Cannot Use A Tool

`forgekit-patch-builder` has guarded permissions by design:

- Read/search tools are allowed.
- Edit/write/patch require confirmation.
- Git and node are allowed.
- npm, task, external regression, and external-directory access require confirmation.
- Web fetch/search are denied.
- Unknown tools are denied.

This is intentional. ForgeKit should produce structured, verified patches, not silently broaden its authority.

## Bootstrap Does Not Appear

Bootstrap injection requires:

```jsonc
{
  "forgekit": {
    "enabled": true,
    "bootstrap": true
  }
}
```

It applies to patch-builder sessions and is de-duplicated per session. Existing non-ForgeKit sessions are unaffected.

## IssueScout Bundle Is Empty

IssueScout marks an issue `needs-clarification` when the issue text lacks enough actionable failure detail. Provide at least:

- expected behavior
- actual behavior
- reproduction steps or failing command
- relevant logs, stack traces, CI link, or environment detail

Actionable bundles create `Reproducer`, `PatchBuilder`, `Verifier`, and `Reviewer` subtasks under `.forgekit/work/<issue-id>/`.

## IssueScout Import Fails

Local issue imports must be either:

- a JSON array of issue objects
- a JSONL file with one issue object per line

Each record needs at least a `title`. ForgeKit accepts native `WorkItem` fields and common GitHub export fields including `number`, `html_url`, `created_at`, `updated_at`, and labels as `{ "name": "bug" }` objects.

Use the `source` option when the manifest should identify the import as a local export instead of preserving per-record source values.

## What To Verify

For code changes that touch ForgeKit triage, commands, skills, hooks, agents, or config schema:

- run the relevant unit tests
- run package typechecks
- run OpenCode QA for OpenCode-connected behavior
- record reviewer-readable evidence under `.omo/evidence/<date>-<slug>/`

Typecheck alone is not enough for runtime-connected changes.
