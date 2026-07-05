import {
  buildIssueBundle,
  collectIssues,
  clusterIssues,
  createRepoProfile,
  createTaskBundle,
  loadIssueSource,
  runIssueScout,
  scanTodoSource,
  type IssueBundle,
  type IssueSourceInput,
  type IssueScoutRunInput,
  type RepoProfileInput,
  type TodoSourceInput,
  type WorkItem,
} from "@oh-my-opencode/forgekit-core"

export type ForgeKitTriageCommand =
  | "repo_profile"
  | "issue_collect"
  | "issue_cluster"
  | "task_bundle_create"
  | "issue_source_load"
  | "todo_source_scan"
  | "issue_scout_run"

export type ForgeKitTriageToolInput = {
  command: string
  input: unknown
}

export type ForgeKitTriageToolResult =
  | {
      success: true
      output: unknown
    }
  | {
      success: false
      error: string
    }

type IssueCollectInput = {
  issues: WorkItem[]
}

type TaskBundleCreateToolInput = {
  workspaceRoot: string
  issue?: WorkItem
  bundle?: IssueBundle
}

export async function runForgeKitTriageTool(
  request: ForgeKitTriageToolInput,
): Promise<ForgeKitTriageToolResult> {
  try {
    switch (request.command) {
      case "repo_profile":
        return { success: true, output: createRepoProfile(request.input as RepoProfileInput) }
      case "issue_collect":
        return { success: true, output: collectIssues((request.input as IssueCollectInput).issues) }
      case "issue_cluster":
        return { success: true, output: clusterIssues((request.input as IssueCollectInput).issues) }
      case "issue_source_load":
        return { success: true, output: await loadIssueSource(request.input as IssueSourceInput) }
      case "todo_source_scan":
        return { success: true, output: await scanTodoSource(request.input as TodoSourceInput) }
      case "task_bundle_create": {
        const input = request.input as TaskBundleCreateToolInput
        const bundle = input.bundle ?? (input.issue ? buildIssueBundle(input.issue) : undefined)
        if (!bundle) {
          return { success: false, error: "task_bundle_create requires issue or bundle input" }
        }
        return {
          success: true,
          output: await createTaskBundle({
            workspaceRoot: input.workspaceRoot,
            bundle,
          }),
        }
      }
      case "issue_scout_run":
        return { success: true, output: await runIssueScout(request.input as IssueScoutRunInput) }
      default:
        return {
          success: false,
          error: `Unsupported ForgeKit triage command: ${request.command}`,
        }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}
