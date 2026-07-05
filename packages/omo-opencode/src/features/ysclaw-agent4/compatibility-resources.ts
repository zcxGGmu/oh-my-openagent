import {
  COMPATIBILITY_LIFECYCLE_COMMAND_NAMES as LEGACY_LIFECYCLE_COMMAND_NAMES,
  COMPATIBILITY_PRIMARY_COMMAND_NAMES as LEGACY_PRIMARY_COMMAND_NAMES,
  COMPATIBILITY_SCHEMA_NAMES as LEGACY_SCHEMA_NAMES,
  COMPATIBILITY_SKILL_NAMES as LEGACY_SKILL_NAMES,
} from "./compatibility-identifiers"
import {
  getYsclawAgent4AgentPath,
  getYsclawAgent4CommandPath,
  getYsclawAgent4FeatureRoot,
  getYsclawAgent4SchemaPath,
  getYsclawAgent4SkillsPath,
  getYsclawAgent4ToolPath,
} from "./resources"
import {
  loadYsclawAgent4Commands,
} from "./commands"

export const COMPATIBILITY_COMMAND_NAMES = LEGACY_PRIMARY_COMMAND_NAMES
export const COMPATIBILITY_LIFECYCLE_COMMAND_NAMES =
  LEGACY_LIFECYCLE_COMMAND_NAMES
export const COMPATIBILITY_SCHEMA_NAMES = LEGACY_SCHEMA_NAMES
export const COMPATIBILITY_SKILL_NAMES = LEGACY_SKILL_NAMES

export const getCompatibilityFeatureRoot = getYsclawAgent4FeatureRoot
export const getCompatibilitySkillsPath = getYsclawAgent4SkillsPath
export const getCompatibilityCommandPath = getYsclawAgent4CommandPath
export const getCompatibilityPatchAgentPath = getYsclawAgent4AgentPath
export const getCompatibilityToolPath = getYsclawAgent4ToolPath
export const getCompatibilitySchemaPath = getYsclawAgent4SchemaPath
export const loadCompatibilityCommandBundle = loadYsclawAgent4Commands
