import { existsSync, readFileSync } from "node:fs"

import yaml from "js-yaml"

import {
  YSCLAW_AGENT4_CANONICAL_PATH_TEMPLATES,
  createYsclawAgent4CanonicalPath,
  getYsclawAgent4CometStatePath,
  isYsclawAgent4ChangeScopedPath,
  isYsclawAgent4InboxPath,
  type YsclawAgent4ManagedPathField,
} from "./paths"

export type YsclawAgent4CometPhase = "open" | "design" | "build" | "verify" | "review" | "archive"

export type YsclawAgent4CometState = {
  activeChange: string
  phase: YsclawAgent4CometPhase
  designDoc?: string
  plan?: string
  rootCauseBlueprint?: string
  verificationReport?: string
  reviewReport?: string
  agent5Package?: string
  raw: Record<string, unknown>
}

export type YsclawAgent4CometStateResult =
  | {
    ok: true
    state: YsclawAgent4CometState
    errors: []
  }
  | {
    ok: false
    state?: undefined
    errors: string[]
  }

const COMET_PHASES = new Set<YsclawAgent4CometPhase>([
  "open",
  "design",
  "build",
  "verify",
  "review",
  "archive",
])

const MANAGED_FIELD_TO_STATE_KEY = {
  root_cause_blueprint: "rootCauseBlueprint",
  verification_report: "verificationReport",
  review_report: "reviewReport",
  agent5_package: "agent5Package",
} as const satisfies Partial<Record<YsclawAgent4ManagedPathField, keyof YsclawAgent4CometState>>

function getStateKeyForManagedPathField(
  field: YsclawAgent4ManagedPathField,
): keyof YsclawAgent4CometState | undefined {
  return Object.prototype.hasOwnProperty.call(MANAGED_FIELD_TO_STATE_KEY, field)
    ? MANAGED_FIELD_TO_STATE_KEY[field as keyof typeof MANAGED_FIELD_TO_STATE_KEY]
    : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function readOptionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key]
  return typeof value === "string" && value.length > 0 ? value : undefined
}

function readPhase(record: Record<string, unknown>, errors: string[]): YsclawAgent4CometPhase {
  const phase = readOptionalString(record, "phase")
  if (phase && COMET_PHASES.has(phase as YsclawAgent4CometPhase)) {
    return phase as YsclawAgent4CometPhase
  }

  errors.push(`phase must be one of ${Array.from(COMET_PHASES).join(", ")}`)
  return "open"
}

function validateManagedPath(args: {
  changeName: string
  field: YsclawAgent4ManagedPathField
  value: string | undefined
  errors: string[]
}): void {
  if (!args.value) {
    return
  }

  if (args.field === "root_cause_blueprint" && isYsclawAgent4InboxPath(args.value)) {
    args.errors.push("root_cause_blueprint must not point to .yuan-sheng/inbox")
    return
  }

  if (!isYsclawAgent4ChangeScopedPath({ changeName: args.changeName, pathValue: args.value })) {
    args.errors.push(`${args.field} must point under .yuan-sheng/${args.changeName}/`)
    return
  }

  const expected = createYsclawAgent4CanonicalPath(args.changeName, args.field)
  if (args.value !== expected) {
    args.errors.push(`${args.field} must equal ${expected}`)
  }
}

export function readYsclawAgent4CometState(args: {
  workspaceRoot: string
  changeName: string
}): YsclawAgent4CometStateResult {
  const cometStatePath = getYsclawAgent4CometStatePath(args)
  if (!existsSync(cometStatePath)) {
    return {
      ok: false,
      errors: [`.comet.yaml not found: ${cometStatePath}`],
    }
  }

  let raw: unknown
  try {
    raw = yaml.load(readFileSync(cometStatePath, "utf8"))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return {
      ok: false,
      errors: [`failed to parse .comet.yaml: ${message}`],
    }
  }

  if (!isRecord(raw)) {
    return {
      ok: false,
      errors: [".comet.yaml must contain a mapping"],
    }
  }

  const errors: string[] = []
  const phase = readPhase(raw, errors)
  const state: YsclawAgent4CometState = {
    activeChange: args.changeName,
    phase,
    raw,
  }

  const designDoc = readOptionalString(raw, "design_doc")
  if (designDoc) state.designDoc = designDoc
  const plan = readOptionalString(raw, "plan")
  if (plan) state.plan = plan

  for (const field of Object.keys(YSCLAW_AGENT4_CANONICAL_PATH_TEMPLATES) as YsclawAgent4ManagedPathField[]) {
    const value = readOptionalString(raw, field)
    validateManagedPath({
      changeName: args.changeName,
      field,
      value,
      errors,
    })

    const stateKey = getStateKeyForManagedPathField(field)
    if (stateKey && value) {
      Object.assign(state, { [stateKey]: value })
    }
  }

  if (errors.length > 0) {
    return {
      ok: false,
      errors,
    }
  }

  return {
    ok: true,
    state,
    errors: [],
  }
}
