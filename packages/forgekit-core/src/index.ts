import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises"
import { join, relative } from "node:path"

export type WorkItemState = "open" | "closed"

export type WorkItem = {
  id: string
  source: string
  title: string
  body: string
  labels?: string[]
  state: WorkItemState
  url?: string
  createdAt?: string
  updatedAt?: string
}

export type EvidenceRef = {
  id: string
  kind: "issue" | "repo" | "log" | "ci" | "note"
  source: string
  workItemId?: string
  url?: string
  summary: string
}

export type RecommendedAgent =
  | "TriageScout"
  | "Reproducer"
  | "PatchBuilder"
  | "Verifier"
  | "Reviewer"

export type Subtask = {
  id: string
  title: string
  description: string
  recommendedAgent: RecommendedAgent
  dependsOn?: string[]
  evidenceRefs: string[]
}

export type IssueBundleStatus = "actionable" | "needs-clarification"

export type OpenSpecPreparation = {
  changeName: string
  summary: string
  candidateCapability: string
}

export type IssueBundle = {
  id: string
  workItem: WorkItem
  status: IssueBundleStatus
  component: string
  summary: string
  evidence: EvidenceRef[]
  subtasks: Subtask[]
  clarifyingQuestions: string[]
  openspecPreparation: OpenSpecPreparation
}

export type RepoProfileInput = {
  root: string
  packageName?: string
  defaultBranch?: string
  languages?: string[]
}

export type RepoProfile = {
  root: string
  packageName: string
  defaultBranch: string
  languages: string[]
}

export type IssueCluster = {
  key: string
  issueIds: string[]
  recommendedAgent: RecommendedAgent
}

export type IssueScoutRunInput = {
  workspaceRoot: string
  issues?: WorkItem[]
  issueSource?: IssueSourceInput
  todoSource?: TodoSourceInput
  repoProfile?: RepoProfileInput
}

export type IssueScoutManifestEntry = {
  issueId: string
  source: string
  status: IssueBundleStatus
  component: string
  summary: string
  changeName: string
  recommendedAgents: RecommendedAgent[]
  bundleDir: string
}

export type IssueScoutManifest = {
  repo: RepoProfile
  totals: {
    inputIssues: number
    openIssues: number
    actionable: number
    needsClarification: number
    bundles: number
  }
  clusters: IssueCluster[]
  bundles: IssueScoutManifestEntry[]
}

export type IssueScoutRunResult = {
  manifestPath: string
  manifest: IssueScoutManifest
}

export type TaskBundleCreateInput = {
  workspaceRoot: string
  bundle: IssueBundle
}

export type TaskBundleCreateResult = {
  bundleDir: string
}

export type IssueSourceFormat = "json" | "jsonl" | "auto"

export type IssueSourceInput = {
  path: string
  format?: IssueSourceFormat
  source?: string
  defaultSource?: string
}

export type TodoSourceInput = {
  root: string
  source?: string
  maxFiles?: number
}

export function createRepoProfile(input: RepoProfileInput): RepoProfile {
  return {
    root: input.root,
    packageName: input.packageName ?? "unknown",
    defaultBranch: input.defaultBranch ?? "main",
    languages: input.languages ?? [],
  }
}

export function collectIssues(issues: WorkItem[]): WorkItem[] {
  return issues.filter((issue) => issue.state === "open")
}

export async function loadIssueSource(input: IssueSourceInput): Promise<WorkItem[]> {
  const text = await readFile(input.path, "utf8")
  const format = resolveIssueSourceFormat(input)
  const records = format === "jsonl" ? parseJsonlRecords(text) : parseJsonRecords(text)
  return records.map((record, index) =>
    normalizeIssueRecord(record, index, {
      source: input.source,
      defaultSource: input.defaultSource ?? "local",
    }),
  )
}

export async function scanTodoSource(input: TodoSourceInput): Promise<WorkItem[]> {
  const source = input.source ?? "repo-todo"
  const files = await listTodoCandidateFiles(input.root, input.maxFiles ?? 500)
  const issues: WorkItem[] = []

  for (const filePath of files) {
    const text = await readFile(filePath, "utf8")
    const relativePath = toPortablePath(relative(input.root, filePath))
    const lines = text.split(/\r?\n/)

    lines.forEach((line, index) => {
      const match = line.match(/\b(TODO|FIXME)(?:\(([^)]+)\))?\s*:?\s*(.+)$/i)
      if (!match) {
        return
      }

      const marker = match[1]?.toUpperCase() === "FIXME" ? "FIXME" : "TODO"
      const component = match[2]?.trim().toLowerCase()
      const detail = stripTrailingCommentClose(match[3]?.trim() ?? "")
      if (detail.length === 0) {
        return
      }

      const lineNumber = index + 1
      const title = component ? `${marker}(${component}): ${detail}` : `${marker}: ${detail}`
      issues.push({
        id: `todo-${slugForTodoId(relativePath)}-${lineNumber}`,
        source,
        title,
        body: `Local ${marker} found in ${relativePath}:${lineNumber}.\n\n${title}`,
        labels: component ? [marker.toLowerCase(), component] : [marker.toLowerCase()],
        state: "open",
        url: `${relativePath}:${lineNumber}`,
      })
    })
  }

  return issues
}

export function buildIssueBundle(workItem: WorkItem): IssueBundle {
  const status = isActionableIssue(workItem) ? "actionable" : "needs-clarification"
  const component = inferComponent(workItem)
  const evidence: EvidenceRef[] = [
    {
      id: `${workItem.id}-issue`,
      kind: "issue",
      source: workItem.source,
      workItemId: workItem.id,
      url: workItem.url,
      summary: workItem.title,
    },
  ]

  return {
    id: workItem.id,
    workItem,
    status,
    component,
    summary: workItem.title,
    evidence,
    subtasks: status === "actionable" ? createDefaultSubtasks(workItem, evidence[0].id) : [],
    clarifyingQuestions: status === "needs-clarification" ? createClarifyingQuestions() : [],
    openspecPreparation: {
      changeName: toChangeName(workItem.title),
      summary: workItem.title,
      candidateCapability: component,
    },
  }
}

export function clusterIssues(issues: WorkItem[]): IssueCluster[] {
  const clusters = new Map<string, IssueCluster>()

  for (const issue of collectIssues(issues)) {
    const bundle = buildIssueBundle(issue)
    const key = `${bundle.component}:${bundle.status}`
    const existing = clusters.get(key)
    if (existing) {
      existing.issueIds.push(issue.id)
      continue
    }
    clusters.set(key, {
      key,
      issueIds: [issue.id],
      recommendedAgent: bundle.status === "actionable" ? "Reproducer" : "TriageScout",
    })
  }

  return [...clusters.values()]
}

export async function createTaskBundle(input: TaskBundleCreateInput): Promise<TaskBundleCreateResult> {
  const bundleDir = join(input.workspaceRoot, ".forgekit", "work", input.bundle.id)
  const evidenceDir = join(bundleDir, "evidence")
  await mkdir(evidenceDir, { recursive: true })

  await writeFile(join(bundleDir, "brief.md"), renderBrief(input.bundle), "utf8")
  await writeFile(join(bundleDir, "context.md"), renderContext(input.bundle), "utf8")
  await writeFile(join(bundleDir, "routing.md"), renderRouting(input.bundle), "utf8")
  await writeFile(
    join(bundleDir, "subtasks.jsonl"),
    input.bundle.subtasks.map((subtask) => JSON.stringify(subtask)).join("\n") +
      (input.bundle.subtasks.length > 0 ? "\n" : ""),
    "utf8",
  )
  await writeFile(
    join(evidenceDir, "issue.json"),
    JSON.stringify(input.bundle.evidence, null, 2) + "\n",
    "utf8",
  )

  return { bundleDir }
}

export async function runIssueScout(input: IssueScoutRunInput): Promise<IssueScoutRunResult> {
  const issues = [
    ...(input.issues ?? []),
    ...(input.issueSource ? await loadIssueSource(input.issueSource) : []),
    ...(input.todoSource ? await scanTodoSource(input.todoSource) : []),
  ]
  const openIssues = collectIssues(issues)
  const bundles = openIssues.map((issue) => buildIssueBundle(issue))
  const bundleEntries: IssueScoutManifestEntry[] = []

  for (const bundle of bundles) {
    const result = await createTaskBundle({
      workspaceRoot: input.workspaceRoot,
      bundle,
    })
    bundleEntries.push({
      issueId: bundle.id,
      source: bundle.workItem.source,
      status: bundle.status,
      component: bundle.component,
      summary: bundle.summary,
      changeName: bundle.openspecPreparation.changeName,
      recommendedAgents: recommendedAgentsForBundle(bundle),
      bundleDir: result.bundleDir,
    })
  }

  const manifest: IssueScoutManifest = {
    repo: createRepoProfile({
      root: input.workspaceRoot,
      ...input.repoProfile,
    }),
    totals: {
      inputIssues: issues.length,
      openIssues: openIssues.length,
      actionable: bundles.filter((bundle) => bundle.status === "actionable").length,
      needsClarification: bundles.filter((bundle) => bundle.status === "needs-clarification").length,
      bundles: bundles.length,
    },
    clusters: clusterIssues(issues),
    bundles: bundleEntries,
  }

  const manifestPath = join(input.workspaceRoot, ".forgekit", "work", "manifest.json")
  await mkdir(join(input.workspaceRoot, ".forgekit", "work"), { recursive: true })
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8")

  return { manifestPath, manifest }
}

function resolveIssueSourceFormat(input: IssueSourceInput): Exclude<IssueSourceFormat, "auto"> {
  if (input.format && input.format !== "auto") {
    return input.format
  }
  return input.path.endsWith(".jsonl") ? "jsonl" : "json"
}

function parseJsonRecords(text: string): unknown[] {
  const parsed = JSON.parse(text) as unknown
  if (!Array.isArray(parsed)) {
    throw new Error("Issue source JSON must be an array")
  }
  return parsed
}

function parseJsonlRecords(text: string): unknown[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as unknown)
}

async function listTodoCandidateFiles(root: string, maxFiles: number): Promise<string[]> {
  const files: string[] = []
  await walkTodoCandidateFiles(root, files, maxFiles)
  return files.sort((left, right) => toPortablePath(relative(root, left)).localeCompare(toPortablePath(relative(root, right))))
}

async function walkTodoCandidateFiles(dir: string, files: string[], maxFiles: number): Promise<void> {
  if (files.length >= maxFiles) {
    return
  }

  let entries: string[]
  try {
    entries = await readdir(dir)
  } catch {
    return
  }

  for (const entryName of entries.sort((left, right) => left.localeCompare(right))) {
    if (files.length >= maxFiles) {
      return
    }
    if (shouldSkipTodoPath(entryName)) {
      continue
    }

    const fullPath = join(dir, entryName)
    let fileStat: Awaited<ReturnType<typeof stat>>
    try {
      fileStat = await stat(fullPath)
    } catch {
      continue
    }

    if (fileStat.isDirectory()) {
      await walkTodoCandidateFiles(fullPath, files, maxFiles)
      continue
    }
    if (fileStat.isFile() && isTodoCandidateFile(entryName)) {
      files.push(fullPath)
    }
  }
}

function shouldSkipTodoPath(name: string): boolean {
  return [
    ".git",
    ".forgekit",
    ".omo",
    ".opencode",
    ".turbo",
    "coverage",
    "dist",
    "node_modules",
  ].includes(name)
}

function isTodoCandidateFile(name: string): boolean {
  return /\.(c|cc|cpp|css|go|h|hpp|html|java|js|jsx|jsonc|kt|md|mjs|py|rs|sh|swift|ts|tsx|txt|yaml|yml)$/i.test(name)
}

function stripTrailingCommentClose(text: string): string {
  return text.replace(/\s*-->\s*$/, "").replace(/\s*\*\/\s*$/, "").trim()
}

function slugForTodoId(path: string): string {
  return path
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function toPortablePath(path: string): string {
  return path.split("\\").join("/")
}

type IssueSourceNormalizationOptions = {
  source?: string
  defaultSource: string
}

function normalizeIssueRecord(
  record: unknown,
  index: number,
  options: IssueSourceNormalizationOptions,
): WorkItem {
  if (!record || typeof record !== "object") {
    throw new Error(`Issue source record ${index + 1} must be an object`)
  }

  const issue = record as Record<string, unknown>
  const idValue = firstString(issue.id, issue.issueId, issue.node_id)
  const numberValue = firstNumber(issue.number)
  const title = firstString(issue.title)
  const body = firstString(issue.body, issue.description) ?? ""

  if (!title) {
    throw new Error(`Issue source record ${index + 1} is missing title`)
  }

  return {
    id: idValue ?? (numberValue !== undefined ? `issue-${numberValue}` : `issue-${index + 1}`),
    source: options.source ?? firstString(issue.source) ?? options.defaultSource,
    title,
    body,
    labels: normalizeLabels(issue.labels),
    state: normalizeIssueState(firstString(issue.state)),
    url: firstString(issue.url, issue.html_url, issue.web_url),
    createdAt: firstString(issue.createdAt, issue.created_at),
    updatedAt: firstString(issue.updatedAt, issue.updated_at),
  }
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) {
      return value
    }
  }
  return undefined
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value
    }
  }
  return undefined
}

function normalizeLabels(labels: unknown): string[] | undefined {
  if (!Array.isArray(labels)) {
    return undefined
  }

  const normalized = labels.flatMap((label) => {
    if (typeof label === "string" && label.trim().length > 0) {
      return [label]
    }
    if (label && typeof label === "object") {
      const name = firstString((label as Record<string, unknown>).name)
      return name ? [name] : []
    }
    return []
  })

  return normalized.length > 0 ? normalized : undefined
}

function normalizeIssueState(state: string | undefined): WorkItemState {
  return state?.toLowerCase() === "closed" ? "closed" : "open"
}

function isActionableIssue(issue: WorkItem): boolean {
  const text = `${issue.title}\n${issue.body}`.toLowerCase()
  const hasFailureSignal = /\b(crash|error|fail|throws|regression|bug|broken|expected)\b/.test(text)
  const hasEnoughContext = issue.body.trim().split(/\s+/).length >= 8
  return hasFailureSignal && hasEnoughContext
}

function inferComponent(issue: WorkItem): string {
  const labels = issue.labels ?? []
  const componentLabel = labels.find((label) =>
    ["cli", "api", "ui", "docs", "config", "lsp", "mcp"].includes(label.toLowerCase()),
  )
  return componentLabel?.toLowerCase() ?? "general"
}

function createDefaultSubtasks(issue: WorkItem, evidenceId: string): Subtask[] {
  return [
    {
      id: `${issue.id}-reproduce`,
      title: `Reproduce ${issue.title}`,
      description: "Create a minimal reproduction and capture the failing command, logs, or test.",
      recommendedAgent: "Reproducer",
      evidenceRefs: [evidenceId],
    },
    {
      id: `${issue.id}-patch`,
      title: `Patch ${issue.title}`,
      description: "Implement the smallest code change that addresses the reproduced failure.",
      recommendedAgent: "PatchBuilder",
      dependsOn: [`${issue.id}-reproduce`],
      evidenceRefs: [evidenceId],
    },
    {
      id: `${issue.id}-verify`,
      title: `Verify ${issue.title}`,
      description: "Run targeted regression checks and relevant package verification.",
      recommendedAgent: "Verifier",
      dependsOn: [`${issue.id}-patch`],
      evidenceRefs: [evidenceId],
    },
    {
      id: `${issue.id}-review`,
      title: `Review ${issue.title}`,
      description: "Review the patch, evidence, risk, and handoff material before integration.",
      recommendedAgent: "Reviewer",
      dependsOn: [`${issue.id}-verify`],
      evidenceRefs: [evidenceId],
    },
  ]
}

function createClarifyingQuestions(): string[] {
  return [
    "What exact behavior is expected?",
    "What command, input, or workflow reproduces the problem?",
    "What observed output, log, or error demonstrates the issue?",
  ]
}

function recommendedAgentsForBundle(bundle: IssueBundle): RecommendedAgent[] {
  const agents = bundle.subtasks.map((subtask) => subtask.recommendedAgent)
  return agents.length > 0 ? agents : ["TriageScout"]
}

function toChangeName(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
  return slug.length > 0 ? `fix-${slug}` : "fix-issue"
}

function renderBrief(bundle: IssueBundle): string {
  return [
    `# ${bundle.id}`,
    "",
    `Status: ${bundle.status}`,
    `Component: ${bundle.component}`,
    `Summary: ${bundle.summary}`,
    "",
    "## OpenSpec Preparation",
    "",
    `- Change: ${bundle.openspecPreparation.changeName}`,
    `- Capability: ${bundle.openspecPreparation.candidateCapability}`,
    "",
  ].join("\n")
}

function renderContext(bundle: IssueBundle): string {
  return [
    `# Context for ${bundle.id}`,
    "",
    "## Source Issue",
    "",
    `Title: ${bundle.workItem.title}`,
    bundle.workItem.url ? `URL: ${bundle.workItem.url}` : undefined,
    "",
    bundle.workItem.body,
    "",
  ].filter((line): line is string => line !== undefined).join("\n")
}

function renderRouting(bundle: IssueBundle): string {
  const routes = bundle.subtasks.map((subtask) => `- ${subtask.recommendedAgent}: ${subtask.title}`)
  const clarifications = bundle.clarifyingQuestions.map((question) => `- ${question}`)

  return [
    `# Routing for ${bundle.id}`,
    "",
    `Recommended status: ${bundle.status}`,
    "",
    "## Next Agents",
    "",
    ...(routes.length > 0 ? routes : ["- TriageScout: collect missing reproduction details"]),
    "",
    "## Clarification",
    "",
    ...(clarifications.length > 0 ? clarifications : ["- No clarification required before reproduction."]),
    "",
  ].join("\n")
}
