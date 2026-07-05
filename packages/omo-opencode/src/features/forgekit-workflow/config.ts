import type { OhMyOpenCodeConfig } from "../../config"
import { FORGEKIT_ARTIFACT_ROOT_DEFAULT } from "./protocol"

type ForgeKitWorkflowSettings = NonNullable<OhMyOpenCodeConfig["forgekit"]>

function getForgeKitWorkflowSettings(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): ForgeKitWorkflowSettings | undefined {
  return pluginConfig?.forgekit
}

function getForgeKitCompatibilitySettings(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): ForgeKitWorkflowSettings | undefined {
  return pluginConfig?.agent4
}

export function isForgeKitWorkflowConfigEnabled(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  return getForgeKitWorkflowSettings(pluginConfig)?.enabled === true ||
    getForgeKitCompatibilitySettings(pluginConfig)?.enabled === true
}

export function areForgeKitWorkflowSkillsConfigured(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  const workflowSettings = getForgeKitWorkflowSettings(pluginConfig)
  const compatibilitySettings = getForgeKitCompatibilitySettings(pluginConfig)
  return isForgeKitWorkflowConfigEnabled(pluginConfig) &&
    workflowSettings?.skills !== false &&
    compatibilitySettings?.skills !== false
}

export function areForgeKitWorkflowCommandsConfigured(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  const workflowSettings = getForgeKitWorkflowSettings(pluginConfig)
  return workflowSettings?.enabled === true &&
    workflowSettings.commands !== false
}

export function areForgeKitCompatibilityCommandsConfigured(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  const compatibilitySettings = getForgeKitCompatibilitySettings(pluginConfig)
  return compatibilitySettings?.enabled === true &&
    compatibilitySettings.commands !== false
}

export function isForgeKitWorkflowBootstrapConfigured(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  const workflowSettings = getForgeKitWorkflowSettings(pluginConfig)
  const compatibilitySettings = getForgeKitCompatibilitySettings(pluginConfig)
  return isForgeKitWorkflowConfigEnabled(pluginConfig) &&
    workflowSettings?.bootstrap !== false &&
    compatibilitySettings?.bootstrap !== false
}

export function isForgeKitWorkflowAutonomySuppressionConfigured(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  const workflowSettings = getForgeKitWorkflowSettings(pluginConfig)
  const compatibilitySettings = getForgeKitCompatibilitySettings(pluginConfig)
  return isForgeKitWorkflowConfigEnabled(pluginConfig) &&
    workflowSettings?.disable_conflicting_autonomy_hooks !== false &&
    compatibilitySettings?.disable_conflicting_autonomy_hooks !== false
}

export function getForgeKitWorkflowArtifactRoot(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): string {
  return getForgeKitWorkflowSettings(pluginConfig)?.root ??
    getForgeKitCompatibilitySettings(pluginConfig)?.root ??
    FORGEKIT_ARTIFACT_ROOT_DEFAULT
}
