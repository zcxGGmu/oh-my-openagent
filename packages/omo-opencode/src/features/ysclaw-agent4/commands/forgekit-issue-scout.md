# /issue-scout

ForgeKit IssueScout entry. Use this command to explore unresolved repository issues and create development handoff bundles for downstream ForgeKit roles.

## Mission

Collect unresolved issues, maintainer notes, CI failures, pasted issue JSON, or local issue exports. Normalize each item into a `WorkItem`, decide whether it is actionable, and prepare durable handoff material.

## Preferred Tool Flow

Use the ForgeKit triage operations in this order when inputs are available:

1. `repo_profile` - summarize repository metadata.
2. `issue_source_load` - load local `.json` arrays or `.jsonl` issue exports when the user provides a file path.
3. `issue_collect` - keep unresolved issues only.
4. `issue_cluster` - group work by component and actionability.
5. `issue_scout_run` - create per-issue bundles and `.forgekit/work/manifest.json`.

When a local source file is available, pass it to `issue_scout_run` as:

```json
{
  "issueSource": {
    "path": "<path-to-issues.json-or-jsonl>",
    "format": "auto",
    "source": "local-issue-export"
  }
}
```

If the runtime tool surface only exposes lower-level primitives, create equivalent files manually under the same contract.

## Output Contract

Write issue handoff material under:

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

## Routing

Actionable issues must route to:

- `Reproducer`
- `PatchBuilder`
- `Verifier`
- `Reviewer`

Issues missing reproduction details, expected behavior, observed behavior, or evidence must be marked `needs-clarification` and routed back to `IssueScout`.

## User Task

<user-task>
$ARGUMENTS
</user-task>
