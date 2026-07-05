import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { describe, expect, test } from "bun:test"
import { runForgeKitTriageTool } from "./tool-runner"

const issue = {
  id: "issue-7",
  source: "fixture",
  title: "API fails on empty token",
  body: "Calling the API with an empty token throws an auth error. Expected a validation message.",
  labels: ["bug", "api"],
  state: "open" as const,
}

describe("runForgeKitTriageTool", () => {
  test("supports repo_profile", async () => {
    const result = await runForgeKitTriageTool({
      command: "repo_profile",
      input: {
        root: "/repo",
        packageName: "widgets",
        defaultBranch: "dev",
        languages: ["TypeScript"],
      },
    })

    expect(result).toEqual({
      success: true,
      output: {
        root: "/repo",
        packageName: "widgets",
        defaultBranch: "dev",
        languages: ["TypeScript"],
      },
    })
  })

  test("supports issue_collect and issue_cluster", async () => {
    const collected = await runForgeKitTriageTool({
      command: "issue_collect",
      input: {
        issues: [issue, { ...issue, id: "closed-issue", state: "closed" }],
      },
    })
    const clustered = await runForgeKitTriageTool({
      command: "issue_cluster",
      input: { issues: [issue] },
    })

    expect(collected.success).toBe(true)
    expect(collected.output).toMatchObject([{ id: "issue-7" }])
    expect(clustered.success).toBe(true)
    expect(clustered.output).toEqual([
      {
        key: "api:actionable",
        issueIds: ["issue-7"],
        recommendedAgent: "Reproducer",
      },
    ])
  })

  test("supports task_bundle_create", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-tool-"))
    try {
      const result = await runForgeKitTriageTool({
        command: "task_bundle_create",
        input: {
          workspaceRoot: root,
          issue,
        },
      })

      expect(result.success).toBe(true)
      expect(result.output).toEqual({
        bundleDir: join(root, ".forgekit", "work", "issue-7"),
      })
      expect(await readFile(join(root, ".forgekit", "work", "issue-7", "routing.md"), "utf8")).toContain("Reviewer")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("supports issue_scout_run and writes a manifest", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-issue-scout-tool-"))
    try {
      const result = await runForgeKitTriageTool({
        command: "issue_scout_run",
        input: {
          workspaceRoot: root,
          repoProfile: {
            root,
            packageName: "widgets",
            defaultBranch: "dev",
            languages: ["TypeScript"],
          },
          issues: [issue, { ...issue, id: "closed-issue", state: "closed" }],
        },
      })

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.output).toMatchObject({
          manifestPath: join(root, ".forgekit", "work", "manifest.json"),
          manifest: {
            totals: {
              inputIssues: 2,
              openIssues: 1,
              actionable: 1,
              needsClarification: 0,
              bundles: 1,
            },
          },
        })
      }
      expect(await readFile(join(root, ".forgekit", "work", "manifest.json"), "utf8")).toContain("\"issueId\": \"issue-7\"")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("supports issue_source_load and issue_scout_run from a local source file", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-issue-source-tool-"))
    try {
      const sourcePath = join(root, "issues.jsonl")
      await writeFile(
        sourcePath,
        [
          JSON.stringify({
            number: 8,
            title: "API fails on empty token",
            body: "Calling the API with an empty token throws an auth error. Expected a validation message.",
            labels: [{ name: "bug" }, { name: "api" }],
            state: "OPEN",
          }),
        ].join("\n") + "\n",
        "utf8",
      )

      const loaded = await runForgeKitTriageTool({
        command: "issue_source_load",
        input: {
          path: sourcePath,
          defaultSource: "local-jsonl",
        },
      })
      const run = await runForgeKitTriageTool({
        command: "issue_scout_run",
        input: {
          workspaceRoot: root,
          issueSource: {
            path: sourcePath,
            source: "local-jsonl",
          },
        },
      })

      expect(loaded.success).toBe(true)
      expect(loaded.output).toMatchObject([{ id: "issue-8", labels: ["bug", "api"], state: "open" }])
      expect(run.success).toBe(true)
      if (run.success) {
        expect(run.output).toMatchObject({
          manifest: {
            totals: {
              inputIssues: 1,
              openIssues: 1,
              actionable: 1,
              needsClarification: 0,
              bundles: 1,
            },
          },
        })
      }
      expect(await readFile(join(root, ".forgekit", "work", "manifest.json"), "utf8")).toContain("\"issueId\": \"issue-8\"")
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("supports todo_source_scan and issue_scout_run from repository TODOs", async () => {
    const root = await mkdtemp(join(tmpdir(), "forgekit-todo-source-tool-"))
    try {
      await writeFile(join(root, "service.ts"), "// FIXME(api): empty token returns a 500 error\n", "utf8")

      const scanned = await runForgeKitTriageTool({
        command: "todo_source_scan",
        input: {
          root,
          source: "repo-todo",
        },
      })
      const run = await runForgeKitTriageTool({
        command: "issue_scout_run",
        input: {
          workspaceRoot: root,
          todoSource: {
            root,
            source: "repo-todo",
          },
        },
      })

      expect(scanned.success).toBe(true)
      expect(scanned.output).toMatchObject([
        {
          id: "todo-service-ts-1",
          source: "repo-todo",
          title: "FIXME(api): empty token returns a 500 error",
          labels: ["fixme", "api"],
          state: "open",
        },
      ])
      expect(run.success).toBe(true)
      if (run.success) {
        expect(run.output).toMatchObject({
          manifest: {
            totals: {
              inputIssues: 1,
              openIssues: 1,
              actionable: 1,
              needsClarification: 0,
              bundles: 1,
            },
          },
        })
      }
      expect(await readFile(join(root, ".forgekit", "work", "manifest.json"), "utf8")).toContain(
        "\"issueId\": \"todo-service-ts-1\"",
      )
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test("returns structured errors for invalid commands", async () => {
    const result = await runForgeKitTriageTool({
      command: "unknown",
      input: {},
    })

    expect(result).toEqual({
      success: false,
      error: "Unsupported ForgeKit triage command: unknown",
    })
  })
})
