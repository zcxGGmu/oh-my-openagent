import {
  COMPATIBILITY_COMMAND_NAMES,
  COMPATIBILITY_LIFECYCLE_COMMAND_NAMES,
  COMPATIBILITY_SCHEMA_NAMES,
  COMPATIBILITY_SKILL_NAMES,
  getCompatibilityCommandPath,
  getCompatibilityFeatureRoot,
  getCompatibilityPatchAgentPath,
  getCompatibilitySchemaPath,
  getCompatibilitySkillsPath,
  getCompatibilityToolPath,
  loadCompatibilityCommandBundle,
} from "./compatibility-resource-boundary"
export { FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID } from "./native-resources"

export const FORGEKIT_COMPATIBILITY_COMMAND_NAMES = COMPATIBILITY_COMMAND_NAMES
export const FORGEKIT_COMPATIBILITY_LIFECYCLE_COMMAND_NAMES =
  COMPATIBILITY_LIFECYCLE_COMMAND_NAMES
export const FORGEKIT_WORKFLOW_SKILL_NAMES = COMPATIBILITY_SKILL_NAMES
export const FORGEKIT_WORKFLOW_SCHEMA_NAMES = COMPATIBILITY_SCHEMA_NAMES

export const getForgeKitCompatibilityFeatureRoot = getCompatibilityFeatureRoot
export const getForgeKitCompatibilitySkillsPath = getCompatibilitySkillsPath
export const getForgeKitCompatibilityCommandPath = getCompatibilityCommandPath
export const getForgeKitCompatibilityPatchAgentPath = getCompatibilityPatchAgentPath
export const getForgeKitCompatibilityToolPath = getCompatibilityToolPath
export const getForgeKitCompatibilitySchemaPath = getCompatibilitySchemaPath
export const loadForgeKitCompatibilityCommandBundle = loadCompatibilityCommandBundle
