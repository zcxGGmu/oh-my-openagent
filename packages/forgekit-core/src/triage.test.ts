import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { describe, expect, test } from "bun:test"
import {
  buildIssueBundle,
  createRepoProfile,
  collectIssues,
  clusterIssues,
  createTaskBundle,
  loadIssueSource,
  scanTodoSource,
  runIssueScout,
  type WorkItem,
} from "./index"

const actionableIssue: WorkItem = {
  id: "issue-42",
  source: "fixture",
  url: "https://github.com/acme/widgets/issues/42",
  title: "CLI crashes when config contains comments",
  body: "Running `widget --config config.jsonc` throws a JSON parse error. Expected JSONC comments to be accepted.",
  labels: ["bug", "cli"],
  state: "open",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-02T00:00:00.000Z",
}

const vagueIssue: WorkItem = {
  id: "issue-43",
  source: "fixture",
  title: "Improve startup",
  body: "It should be better.",
  labels: ["enhancement"],
  state: "open",
}

describe("ForgeKit triage scout core", () => {
  test("collectIssues keeps unresolved issues and repo_profile summarizes local metadata", () => {
    const profile = createRepoProfile({
      root: "/repo",
      packageName: "widgets",
      defaultBranch: "main",
      languages: ["TypeScript"],
    })
    const issues = collectIssues([actionableIssue, { ...vagueIssue, id: "closed-1", state: "closed" }])

    expect(profile).toEqual({
      root: "/repo",
      packageName: "widgets",
      defaultBranch: "main",
      languages: ["TypeScript"],
    })
    expect(issues.map((issue) => issue.id)).toEqual(["issue-42"])
  })

  test("buildIssueBundle turns an actionable issue into downstream subtasks and routing", () => {
    const bundle = buildIssueBundle(actionableIssue)

    expect(bundle.status).toBe("actionable")
    expect(bundle.subtasks.map((task) => task.recommendedAgent)).toEqual([
      "Reproducer",
      "PatchBuilder",
      "Verifier",
      "Reviewer",
    ])
    expect(bundle.subtasks[0]?.title).toContain("Reproduce")
    expect(bundle.evidence[0]).toMatchObject({
      kind: "issue",
      source: "fixture",
      workItemId: "issue-42",
    })
    expect(bundle.openspecPreparation.changeName).toBe("fix-cli-crashes-when-config-contains-comments")
  })

  test("buildIssueBundle marks vague issues as needs-clarification", () => {
    const bundle = buildIssueBundle(vagueIssue)

    expect(bundle.status).toBe("needs-clarification")
    expect(bundle.subtasks).toEqual([])
    expect(bundle.clarifyingQuestions).toContain("What exact behavior is expected?")
  })

  test("issue_cluster groups open issues by component and actionability", () => {
    const clusters = clusterIssues([actionableIssue, vagueIssue])

    expect(clusters).toEqual([
      {
        key: "cli:actionable",
        issueIds: ["issue-42"],
        recommendedAgent: "Reproducer",
      },
      {
        key: "general:needs-clarification",
        issueIds: ["issue-43"],
        recommendedAgent: "TriageScout",
      },
    ])
  })

  test("task_bundle_create writes handoff files under .forgekit/work/<issue-id>", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-triage-"))
    try {
      const bundle = buildIssueBundle(actionableIssue)
      const result = await createTaskBundle({
        workspaceRoot: root,
        bundle,
      })

      expect(result.bundleDir).toBe(join(root, ".forgekit", "work", "issue-42"))
      expect(await readFile(join(result.bundleDir, "brief.md"), "utf8")).toContain("# issue-42")
      expect(await readFile(join(result.bundleDir, "context.md"), "utf8")).toContain(actionableIssue.body)
      expect(await readFile(join(result.bundleDir, "routing.md"), "utf8")).toContain("PatchBuilder")
      expect(await readFile(join(result.bundleDir, "subtasks.jsonl"), "utf8")).toContain("\"recommendedAgent\":\"Verifier\"")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("runIssueScout writes per-issue bundles and a repository manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-issue-scout-"))
    try {
      const result = await runIssueScout({
        workspaceRoot: root,
        repoProfile: {
          root,
          packageName: "widgets",
          defaultBranch: "dev",
          languages: ["TypeScript"],
        },
        issues: [actionableIssue, vagueIssue, { ...actionableIssue, id: "closed-2", state: "closed" }],
      })

      expect(result.manifestPath).toBe(join(root, ".forgekit", "work", "manifest.json"))
      expect(result.manifest.totals).toEqual({
        inputIssues: 3,
        openIssues: 2,
        actionable: 1,
        needsClarification: 1,
        bundles: 2,
      })
      expect(result.manifest.bundles.map((bundle) => bundle.issueId)).toEqual(["issue-42", "issue-43"])
      expect(result.manifest.bundles[0]).toMatchObject({
        issueId: "issue-42",
        recommendedAgents: ["Reproducer", "PatchBuilder", "Verifier", "Reviewer"],
      })
      expect(result.manifest.bundles[1]).toMatchObject({
        issueId: "issue-43",
        recommendedAgents: ["TriageScout"],
      })
      expect(await readFile(result.manifestPath, "utf8")).toContain("\"packageName\": \"widgets\"")
      expect(await readFile(join(root, ".forgekit", "work", "issue-43", "routing.md"), "utf8")).toContain("collect missing reproduction details")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("loadIssueSource reads JSON arrays and normalizes GitHub-style issues", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-issue-source-json-"))
    try {
      const sourcePath = join(root, "issues.json")
      await writeFile(
        sourcePath,
        JSON.stringify(
          [
            {
              number: 12,
              title: "CLI crashes when config contains comments",
              body: "Running `widget --config config.jsonc` throws a JSON parse error. Expected JSONC comments to be accepted.",
              labels: [{ name: "bug" }, { name: "cli" }],
              state: "OPEN",
              url: "https://github.com/acme/widgets/issues/12",
              createdAt: "2026-07-01T00:00:00.000Z",
              updatedAt: "2026-07-02T00:00:00.000Z",
            },
          ],
          null,
          2,
        ),
        "utf8",
      )

      const issues = await loadIssueSource({
        path: sourcePath,
        defaultSource: "github-local-export",
      })

      expect(issues).toEqual([
        {
          id: "issue-12",
          source: "github-local-export",
          title: "CLI crashes when config contains comments",
          body: "Running `widget --config config.jsonc` throws a JSON parse error. Expected JSONC comments to be accepted.",
          labels: ["bug", "cli"],
          state: "open",
          url: "https://github.com/acme/widgets/issues/12",
          createdAt: "2026-07-01T00:00:00.000Z",
          updatedAt: "2026-07-02T00:00:00.000Z",
        },
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("runIssueScout reads JSONL issue sources and writes the manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-issue-source-jsonl-"))
    try {
      const sourcePath = join(root, "issues.jsonl")
      await writeFile(
        sourcePath,
        [
          JSON.stringify(actionableIssue),
          JSON.stringify({ ...vagueIssue, id: "issue-44" }),
          JSON.stringify({ ...actionableIssue, id: "closed-3", state: "closed" }),
        ].join("\n") + "\n",
        "utf8",
      )

      const result = await runIssueScout({
        workspaceRoot: root,
        issueSource: {
          path: sourcePath,
          format: "jsonl",
          source: "local-jsonl",
        },
      })

      expect(result.manifest.totals).toEqual({
        inputIssues: 3,
        openIssues: 2,
        actionable: 1,
        needsClarification: 1,
        bundles: 2,
      })
      expect(result.manifest.bundles.map((bundle) => bundle.issueId)).toEqual(["issue-42", "issue-44"])
      expect(await readFile(result.manifestPath, "utf8")).toContain("\"source\": \"local-jsonl\"")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("scanTodoSource turns local TODO and FIXME comments into open work items", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-todo-source-"))
    try {
      await writeFile(
        join(root, "src.ts"),
        [
          "export function parseConfig() {",
          "  // TODO(cli): handle comments in config files",
          "  return JSON.parse('{}')",
          "}",
          "",
          "// FIXME: API fails when token is empty",
        ].join("\n"),
        "utf8",
      )
      await writeFile(join(root, "README.md"), "<!-- TODO(docs): document setup failure mode -->\n", "utf8")

      const issues = await scanTodoSource({
        root,
        source: "repo-todo",
      })

      expect(issues).toEqual([
        {
          id: "todo-readme-md-1",
          source: "repo-todo",
          title: "TODO(docs): document setup failure mode",
          body: "Local TODO found in README.md:1.\n\nTODO(docs): document setup failure mode",
          labels: ["todo", "docs"],
          state: "open",
          url: "README.md:1",
        },
        {
          id: "todo-src-ts-2",
          source: "repo-todo",
          title: "TODO(cli): handle comments in config files",
          body: "Local TODO found in src.ts:2.\n\nTODO(cli): handle comments in config files",
          labels: ["todo", "cli"],
          state: "open",
          url: "src.ts:2",
        },
        {
          id: "todo-src-ts-6",
          source: "repo-todo",
          title: "FIXME: API fails when token is empty",
          body: "Local FIXME found in src.ts:6.\n\nFIXME: API fails when token is empty",
          labels: ["fixme"],
          state: "open",
          url: "src.ts:6",
        },
      ])
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("runIssueScout combines local TODO source items with inline issues", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-issue-scout-todo-"))
    try {
      await writeFile(join(root, "worker.ts"), "// TODO(worker): revisit queue retry behavior\n", "utf8")

      const result = await runIssueScout({
        workspaceRoot: root,
        issues: [actionableIssue],
        todoSource: {
          root,
          source: "repo-todo",
        },
      })

      expect(result.manifest.totals).toEqual({
        inputIssues: 2,
        openIssues: 2,
        actionable: 1,
        needsClarification: 1,
        bundles: 2,
      })
      expect(result.manifest.bundles.map((bundle) => bundle.issueId)).toEqual([
        "issue-42",
        "todo-worker-ts-1",
      ])
      expect(await readFile(join(root, ".forgekit", "work", "todo-worker-ts-1", "context.md"), "utf8")).toContain(
        "Local TODO found in worker.ts:1.",
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
