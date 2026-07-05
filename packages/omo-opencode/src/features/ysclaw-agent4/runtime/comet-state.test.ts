import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { afterEach, describe, expect, it } from "bun:test"

import {
  createYsclawAgent4CanonicalPath,
  getYsclawAgent4ChangeDir,
  getYsclawAgent4CometStatePath,
} from "./paths"
import { readYsclawAgent4CometState } from "./comet-state"

describe("Agent4 Comet state adapter", () => {
  const tempDirs: string[] = []

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  function createWorkspace(): string {
    const workspace = mkdtempSync(join(tmpdir(), "ysclaw-agent4-comet-state-"))
    tempDirs.push(workspace)
    return workspace
  }

  function writeCometState(workspace: string, changeName: string, content: string): void {
    const changeDir = getYsclawAgent4ChangeDir({ workspaceRoot: workspace, changeName })
    mkdirSync(changeDir, { recursive: true })
    writeFileSync(getYsclawAgent4CometStatePath({ workspaceRoot: workspace, changeName }), content, "utf8")
  }

  it("#given a complete .comet.yaml #when read #then returns phase and managed artifact paths", () => {
    //#given
    const workspace = createWorkspace()
    writeCometState(workspace, "perf-fix", [
      "workflow: full",
      "phase: build",
      "design_doc: docs/superpowers/specs/2026-07-04-perf-fix-design.md",
      "plan: docs/superpowers/plans/2026-07-04-perf-fix.md",
      "root_cause_blueprint: .yuan-sheng/perf-fix/agent3/root-cause-blueprint.json",
      "verification_report: .yuan-sheng/perf-fix/reports/test-report.md",
      "review_report: .yuan-sheng/perf-fix/reviews/opencode-patch-review.md",
      "agent5_package: .yuan-sheng/perf-fix/agent5/verified-patch-package.json",
      "verify_result: pending",
      "review_result: pending",
      "archived: false",
      "",
    ].join("\n"))

    //#when
    const result = readYsclawAgent4CometState({
      workspaceRoot: workspace,
      changeName: "perf-fix",
    })

    //#then
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error(result.errors.join("\n"))
    expect(result.state).toMatchObject({
      activeChange: "perf-fix",
      phase: "build",
      designDoc: "docs/superpowers/specs/2026-07-04-perf-fix-design.md",
      plan: "docs/superpowers/plans/2026-07-04-perf-fix.md",
      rootCauseBlueprint: ".yuan-sheng/perf-fix/agent3/root-cause-blueprint.json",
      verificationReport: ".yuan-sheng/perf-fix/reports/test-report.md",
      reviewReport: ".yuan-sheng/perf-fix/reviews/opencode-patch-review.md",
      agent5Package: ".yuan-sheng/perf-fix/agent5/verified-patch-package.json",
    })
    expect(result.errors).toEqual([])
  })

  it("#given root_cause_blueprint points to inbox #when read #then fails closed", () => {
    //#given
    const workspace = createWorkspace()
    writeCometState(workspace, "perf-fix", [
      "phase: build",
      "root_cause_blueprint: .yuan-sheng/inbox/root-cause-blueprint.json",
      "",
    ].join("\n"))

    //#when
    const result = readYsclawAgent4CometState({
      workspaceRoot: workspace,
      changeName: "perf-fix",
    })

    //#then
    expect(result.ok).toBe(false)
    expect(result.errors.join("\n")).toContain("root_cause_blueprint must not point to .yuan-sheng/inbox")
  })

  it("#given a managed path points to another change #when read #then reports canonical path error", () => {
    //#given
    const workspace = createWorkspace()
    writeCometState(workspace, "perf-fix", [
      "phase: verify",
      "verification_report: .yuan-sheng/other-change/reports/test-report.md",
      "",
    ].join("\n"))

    //#when
    const result = readYsclawAgent4CometState({
      workspaceRoot: workspace,
      changeName: "perf-fix",
    })

    //#then
    expect(result.ok).toBe(false)
    expect(result.errors.join("\n")).toContain("verification_report must point under .yuan-sheng/perf-fix/")
  })

  it("#given .comet.yaml is missing #when read #then returns a structured missing-state error", () => {
    //#given
    const workspace = createWorkspace()

    //#when
    const result = readYsclawAgent4CometState({
      workspaceRoot: workspace,
      changeName: "missing-change",
    })

    //#then
    expect(result).toMatchObject({
      ok: false,
    })
    expect(result.errors.join("\n")).toContain(".comet.yaml not found")
  })

  it("#given path helpers are used #when canonical path is requested #then returns change-scoped protocol path", () => {
    //#when
    const rootCausePath = createYsclawAgent4CanonicalPath("perf-fix", "root_cause_blueprint")
    const reviewPath = createYsclawAgent4CanonicalPath("perf-fix", "review_report")

    //#then
    expect(rootCausePath).toBe(".yuan-sheng/perf-fix/agent3/root-cause-blueprint.json")
    expect(reviewPath).toBe(".yuan-sheng/perf-fix/reviews/opencode-patch-review.md")
  })
})
