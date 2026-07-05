import { existsSync, readFileSync } from "node:fs"
import { relative, resolve } from "node:path"

import { getYsclawAgent4ToolPath } from "../resources"

type BaseInput = {
  workspaceRoot: string
  timeoutMs?: number
}

type ValidateInput = BaseInput & {
  command: "validate"
  schemaName: "root-cause-blueprint" | "patch-plan" | "patch-candidate" | "patch-regression-result" | "verified-patch-package"
  jsonPath: string
}

type PlanInput = BaseInput & {
  command: "plan"
  blueprintPath: string
  outputPath?: string
}

type CandidateInput = BaseInput & {
  command: "candidate"
  planPath: string
  diffPath: string
  outputPath?: string
}

type NormalizeRegressionInput = BaseInput & {
  command: "normalize-regression"
  inputPath: string
  outputPath?: string
}

type PackageInput = BaseInput & {
  command: "package"
  blueprintPath: string
  planPath: string
  candidatePath: string
  regressionPath: string
  outputPath?: string
}

export type YsclawAgent4ToolInput =
  | ValidateInput
  | PlanInput
  | CandidateInput
  | NormalizeRegressionInput
  | PackageInput

export type YsclawAgent4ToolResult = {
  success: boolean
  exitCode: number
  stdout: string
  stderr: string
  outputText: string
}

const DEFAULT_TIMEOUT_MS = 30_000

function createFailure(stderr: string, exitCode = -1): YsclawAgent4ToolResult {
  return {
    success: false,
    exitCode,
    stdout: "",
    stderr,
    outputText: "",
  }
}

function isInsideWorkspace(workspaceRoot: string, targetPath: string): boolean {
  const relativePath = relative(workspaceRoot, targetPath)
  return relativePath === "" || (!relativePath.startsWith("..") && !resolve(relativePath).startsWith(".."))
}

function resolveWorkspacePath(workspaceRoot: string, label: string, pathValue: string | undefined): string | "-" | YsclawAgent4ToolResult {
  if (pathValue === undefined || pathValue === "-") {
    return "-"
  }

  const absoluteWorkspace = resolve(workspaceRoot)
  const absolutePath = resolve(absoluteWorkspace, pathValue)
  if (!isInsideWorkspace(absoluteWorkspace, absolutePath)) {
    return createFailure(`${label} is outside workspace: ${pathValue}`)
  }

  return absolutePath
}

function pushWorkspacePath(
  args: string[],
  workspaceRoot: string,
  label: string,
  pathValue: string | undefined,
): YsclawAgent4ToolResult | undefined {
  const resolvedPath = resolveWorkspacePath(workspaceRoot, label, pathValue)
  if (typeof resolvedPath !== "string") {
    return resolvedPath
  }
  args.push(resolvedPath)
  return undefined
}

function buildToolArgs(input: YsclawAgent4ToolInput): string[] | YsclawAgent4ToolResult {
  const workspaceRoot = resolve(input.workspaceRoot)
  const args = [getYsclawAgent4ToolPath(), input.command]

  if (!existsSync(workspaceRoot)) {
    return createFailure(`workspace does not exist: ${input.workspaceRoot}`)
  }

  switch (input.command) {
    case "validate": {
      args.push(input.schemaName)
      return pushWorkspacePath(args, workspaceRoot, "jsonPath", input.jsonPath) ?? args
    }
    case "plan": {
      return pushWorkspacePath(args, workspaceRoot, "blueprintPath", input.blueprintPath) ??
        pushWorkspacePath(args, workspaceRoot, "outputPath", input.outputPath) ??
        args
    }
    case "candidate": {
      return pushWorkspacePath(args, workspaceRoot, "planPath", input.planPath) ??
        pushWorkspacePath(args, workspaceRoot, "diffPath", input.diffPath) ??
        pushWorkspacePath(args, workspaceRoot, "outputPath", input.outputPath) ??
        args
    }
    case "normalize-regression": {
      return pushWorkspacePath(args, workspaceRoot, "inputPath", input.inputPath) ??
        pushWorkspacePath(args, workspaceRoot, "outputPath", input.outputPath) ??
        args
    }
    case "package": {
      return pushWorkspacePath(args, workspaceRoot, "blueprintPath", input.blueprintPath) ??
        pushWorkspacePath(args, workspaceRoot, "planPath", input.planPath) ??
        pushWorkspacePath(args, workspaceRoot, "candidatePath", input.candidatePath) ??
        pushWorkspacePath(args, workspaceRoot, "regressionPath", input.regressionPath) ??
        pushWorkspacePath(args, workspaceRoot, "outputPath", input.outputPath) ??
        args
    }
  }
}

function readOutputText(input: YsclawAgent4ToolInput, stdout: string): string {
  if ("outputPath" in input && input.outputPath && input.outputPath !== "-") {
    const outputPath = resolve(resolve(input.workspaceRoot), input.outputPath)
    if (existsSync(outputPath)) {
      return readFileSync(outputPath, "utf8")
    }
  }

  return stdout
}

export async function runYsclawAgent4Tool(input: YsclawAgent4ToolInput): Promise<YsclawAgent4ToolResult> {
  const toolArgs = buildToolArgs(input)
  if (!Array.isArray(toolArgs)) {
    return toolArgs
  }

  const abortController = new AbortController()
  const timeout = setTimeout(() => abortController.abort(), input.timeoutMs ?? DEFAULT_TIMEOUT_MS)

  try {
    const subprocess = Bun.spawn(["node", ...toolArgs], {
      cwd: resolve(input.workspaceRoot),
      stdout: "pipe",
      stderr: "pipe",
      signal: abortController.signal,
    })
    const [stdout, stderr, exitCode] = await Promise.all([
      new Response(subprocess.stdout).text(),
      new Response(subprocess.stderr).text(),
      subprocess.exited,
    ])
    const success = exitCode === 0

    return {
      success,
      exitCode,
      stdout,
      stderr,
      outputText: success ? readOutputText(input, stdout) : stdout,
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return createFailure(message)
  } finally {
    clearTimeout(timeout)
  }
}
