import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import {
  COMPATIBILITY_LIFECYCLE_COMMAND_NAMES,
  COMPATIBILITY_PATCH_AGENT_ID,
  COMPATIBILITY_PRIMARY_COMMAND_NAMES,
  COMPATIBILITY_SCHEMA_NAMES,
  COMPATIBILITY_SKILL_NAMES,
} from "./compatibility-identifiers"

const FEATURE_ROOT = dirname(fileURLToPath(import.meta.url))

export const YSCLAW_AGENT4_AGENT_ID = COMPATIBILITY_PATCH_AGENT_ID

export const YSCLAW_AGENT4_COMMAND_NAMES = COMPATIBILITY_PRIMARY_COMMAND_NAMES

export const YSCLAW_AGENT4_LIFECYCLE_COMMAND_NAMES =
  COMPATIBILITY_LIFECYCLE_COMMAND_NAMES

export const YSCLAW_AGENT4_SKILL_NAMES = COMPATIBILITY_SKILL_NAMES

export const YSCLAW_AGENT4_SCHEMA_NAMES = COMPATIBILITY_SCHEMA_NAMES

export function getYsclawAgent4FeatureRoot(): string {
  return FEATURE_ROOT
}

export function getYsclawAgent4SkillsPath(): string {
  return join(FEATURE_ROOT, "skills")
}

export function getYsclawAgent4CommandPath(commandName: string): string {
  return join(FEATURE_ROOT, "commands", `${commandName}.md`)
}

export function getYsclawAgent4AgentPath(): string {
  return join(FEATURE_ROOT, "agents", `${YSCLAW_AGENT4_AGENT_ID}.md`)
}

export function getYsclawAgent4ToolPath(): string {
  return join(FEATURE_ROOT, "tools", "ysclaw-agent4-tools.js")
}

export function getYsclawAgent4SchemaPath(schemaName: string): string {
  return join(FEATURE_ROOT, "schemas", schemaName)
}

export {
  FORGEKIT_COMMAND_ALIASES,
  FORGEKIT_COMPATIBILITY_COMMAND_TARGETS,
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_COMPATIBILITY_SKILL_TARGETS,
  FORGEKIT_PATCH_AGENT_ID,
  FORGEKIT_TRIAGE_COMMAND_NAMES,
} from "../forgekit-workflow/native-resources"
