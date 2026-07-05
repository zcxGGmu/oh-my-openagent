import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

import { afterEach, describe, expect, it } from "bun:test"

import { runYsclawAgent4Tool } from "./tool-runner"

const BLUEPRINT = {
  schemaVersion: "ysclaw.root_cause_blueprint.v1",
  blueprintId: "bp-slow-query",
  source: {
    agent: "explore",
    createdAt: "2026-07-04T00:00:00.000Z",
  },
  problem: {
    summary: "Slow query path needs a focused patch.",
    evidence: ["agent1 reproduced the slow query regression"],
  },
  rootCause: {
    summary: "Missing indexed lookup causes repeated scans.",
    candidateFiles: ["src/query.ts"],
    performanceFactors: ["scan amplification"],
  },
  constraints: {
    riskLevel: "medium",
    mustPreserve: ["public API"],
  },
  validation: {
    requiredTests: ["slow-query"],
  },
}

const DIFF = [
  "diff --git a/src/query.ts b/src/query.ts",
  "index 1111111..2222222 100644",
  "--- a/src/query.ts",
  "+++ b/src/query.ts",
  "@@ -1 +1 @@",
  "-scan()",
  "+indexedScan()",
  "",
].join("\n")

describe("runYsclawAgent4Tool", () => {
  const tempDirs: string[] = []

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  function createWorkspace(): string {
    const workspace = mkdtempSync(join(tmpdir(), "ysclaw-agent4-runner-"))
    tempDirs.push(workspace)
    return workspace
  }

  it("#given a valid blueprint #when validate root-cause-blueprint runs #then returns captured success output", async () => {
    //#given
    const workspace = createWorkspace()
    const blueprintPath = join(workspace, "blueprint.json")
    writeFileSync(blueprintPath, JSON.stringify(BLUEPRINT), "utf8")

    //#when
    const result = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "validate",
      schemaName: "root-cause-blueprint",
      jsonPath: blueprintPath,
    })

    //#then
    expect(result).toMatchObject({
      success: true,
      exitCode: 0,
      stderr: "",
    })
    expect(JSON.parse(result.stdout)).toEqual({ valid: true })
  })

  it("#given a valid blueprint #when plan writes output #then constrains arguments and creates the patch plan", async () => {
    //#given
    const workspace = createWorkspace()
    const blueprintPath = join(workspace, "blueprint.json")
    const outputPath = join(workspace, "patch-plan.json")
    writeFileSync(blueprintPath, JSON.stringify(BLUEPRINT), "utf8")

    //#when
    const result = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "plan",
      blueprintPath,
      outputPath,
    })

    //#then
    expect(result.success).toBe(true)
    const plan = JSON.parse(result.outputText)
    expect(plan).toMatchObject({
      schemaVersion: "ysclaw.patch_plan.v1",
      patchPlanId: "pp-bp-slow-query",
      blueprintId: "bp-slow-query",
    })
    expect(plan.validationPlan.commands).toEqual(["agent1 patch_regression --case slow-query"])
  })

  it("#given a path outside the workspace #when runner is invoked #then it fails before spawning the tool", async () => {
    //#given
    const workspace = createWorkspace()
    const outsidePath = resolve(workspace, "..", "outside-blueprint.json")

    //#when
    const result = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "validate",
      schemaName: "root-cause-blueprint",
      jsonPath: outsidePath,
    })

    //#then
    expect(result).toMatchObject({
      success: false,
      exitCode: -1,
      stdout: "",
    })
    expect(result.stderr).toContain("outside workspace")
  })

  it("#given invalid schema data #when validate runs #then returns nonzero exit and stderr", async () => {
    //#given
    const workspace = createWorkspace()
    const invalidPath = join(workspace, "invalid.json")
    writeFileSync(invalidPath, JSON.stringify({ schemaVersion: "wrong" }), "utf8")

    //#when
    const result = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "validate",
      schemaName: "root-cause-blueprint",
      jsonPath: invalidPath,
    })

    //#then
    expect(result.success).toBe(false)
    expect(result.exitCode).toBe(1)
    expect(result.stderr).toContain("缺少必需属性")
  })

  it("#given matching artifacts #when package runs #then returns a verified patch package", async () => {
    //#given
    const workspace = createWorkspace()
    const blueprintPath = join(workspace, "blueprint.json")
    const planPath = join(workspace, "plan.json")
    const diffPath = join(workspace, "diff.patch")
    const candidatePath = join(workspace, "candidate.json")
    const rawRegressionPath = join(workspace, "raw-regression.json")
    const regressionPath = join(workspace, "regression.json")
    writeFileSync(blueprintPath, JSON.stringify(BLUEPRINT), "utf8")
    writeFileSync(diffPath, DIFF, "utf8")

    const planResult = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "plan",
      blueprintPath,
      outputPath: planPath,
    })
    expect(planResult.success).toBe(true)
    const candidateResult = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "candidate",
      planPath,
      diffPath,
      outputPath: candidatePath,
    })
    expect(candidateResult.success).toBe(true)
    const candidate = JSON.parse(candidateResult.outputText)
    writeFileSync(rawRegressionPath, JSON.stringify({
      patchCandidateId: candidate.patchCandidateId,
      status: "passed",
      command: "agent1 patch_regression --case slow-query",
      tests: [{ name: "slow-query", status: "passed" }],
      artifacts: ["artifacts/slow-query.log"],
    }), "utf8")
    const regressionResult = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "normalize-regression",
      inputPath: rawRegressionPath,
      outputPath: regressionPath,
    })
    expect(regressionResult.success).toBe(true)

    //#when
    const packageResult = await runYsclawAgent4Tool({
      workspaceRoot: workspace,
      command: "package",
      blueprintPath,
      planPath,
      candidatePath,
      regressionPath,
    })

    //#then
    expect(packageResult.success).toBe(true)
    const verifiedPackage = JSON.parse(packageResult.outputText)
    expect(verifiedPackage).toMatchObject({
      schemaVersion: "ysclaw.verified_patch_package.v1",
      blueprintId: "bp-slow-query",
      verification: { status: "verified" },
      handoff: { targetAgent: "agent5" },
    })
  })
})
