export {
  FORGEKIT_COMPATIBILITY_COMMAND_NAMES,
  FORGEKIT_COMPATIBILITY_LIFECYCLE_COMMAND_NAMES,
  FORGEKIT_WORKFLOW_SCHEMA_NAMES,
  FORGEKIT_WORKFLOW_SKILL_NAMES,
} from "./compatibility-assets"
import {
  getForgeKitCompatibilityCommandPath,
  getForgeKitCompatibilityFeatureRoot,
  getForgeKitCompatibilityPatchAgentPath,
  getForgeKitCompatibilitySchemaPath,
  getForgeKitCompatibilitySkillsPath,
  getForgeKitCompatibilityToolPath,
} from "./compatibility-assets"
export {
  FORGEKIT_COMMAND_ALIASES,
  FORGEKIT_COMPATIBILITY_COMMAND_TARGETS,
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_COMPATIBILITY_SKILL_TARGETS,
  FORGEKIT_PATCH_AGENT_ID,
  FORGEKIT_TRIAGE_COMMAND_NAMES,
} from "./native-resources"

export function getForgeKitWorkflowFeatureRoot(): string {
  return getForgeKitCompatibilityFeatureRoot()
}

export function getForgeKitWorkflowSkillsPath(): string {
  return getForgeKitCompatibilitySkillsPath()
}

export function getForgeKitWorkflowCommandPath(commandName: string): string {
  return getForgeKitCompatibilityCommandPath(commandName)
}

export function getForgeKitWorkflowPatchAgentPath(): string {
  return getForgeKitCompatibilityPatchAgentPath()
}

export function getForgeKitWorkflowToolPath(): string {
  return getForgeKitCompatibilityToolPath()
}

export function getForgeKitWorkflowSchemaPath(schemaName: string): string {
  return getForgeKitCompatibilitySchemaPath(schemaName)
}
