import { join, resolve } from "node:path"

export const YSCLAW_AGENT4_DEFAULT_FACT_ROOT = ".yuan-sheng"

export const YSCLAW_AGENT4_CANONICAL_PATH_TEMPLATES = {
  root_cause_blueprint: "agent3/root-cause-blueprint.json",
  verification_report: "reports/test-report.md",
  review_report: "reviews/opencode-patch-review.md",
  review_json: "reviews/opencode-patch-review.json",
  development_summary: "reports/development-summary.md",
  agent5_patch: "agent5/patch.diff",
  agent5_package: "agent5/verified-patch-package.json",
} as const

export type YsclawAgent4ManagedPathField = keyof typeof YSCLAW_AGENT4_CANONICAL_PATH_TEMPLATES

export function getYsclawAgent4ChangeDir(args: {
  workspaceRoot: string
  changeName: string
}): string {
  return resolve(args.workspaceRoot, "openspec", "changes", args.changeName)
}

export function getYsclawAgent4CometStatePath(args: {
  workspaceRoot: string
  changeName: string
}): string {
  return join(getYsclawAgent4ChangeDir(args), ".comet.yaml")
}

export function createYsclawAgent4CanonicalPath(
  changeName: string,
  field: YsclawAgent4ManagedPathField,
): string {
  return `${YSCLAW_AGENT4_DEFAULT_FACT_ROOT}/${changeName}/${YSCLAW_AGENT4_CANONICAL_PATH_TEMPLATES[field]}`
}

export function isYsclawAgent4ChangeScopedPath(args: {
  changeName: string
  pathValue: string
}): boolean {
  return args.pathValue.startsWith(`${YSCLAW_AGENT4_DEFAULT_FACT_ROOT}/${args.changeName}/`)
}

export function isYsclawAgent4InboxPath(pathValue: string): boolean {
  return pathValue === `${YSCLAW_AGENT4_DEFAULT_FACT_ROOT}/inbox/root-cause-blueprint.json` ||
    pathValue.startsWith(`${YSCLAW_AGENT4_DEFAULT_FACT_ROOT}/inbox/`)
}
