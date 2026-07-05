import { readFileSync } from "node:fs"
import type { OhMyOpenCodeConfig } from "../../config"
import type { AgentSourceMap } from "../../plugin-handlers/agent-config-types"
import {
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
  getForgeKitWorkflowPatchAgentPath,
  getForgeKitWorkflowSkillsPath,
} from "./resources"
import {
  areForgeKitWorkflowSkillsConfigured,
  isForgeKitWorkflowConfigEnabled,
} from "./config"

const FORGEKIT_PATCH_BUILDER_PERMISSION: Record<string, "allow" | "ask" | "deny"> = {
  "*": "deny",
  grep: "allow",
  glob: "allow",
  read: "allow",
  list: "allow",
  edit: "ask",
  write: "ask",
  patch: "ask",
  git: "allow",
  node: "allow",
  npm: "ask",
  agent1: "ask",
  task: "ask",
  "task_*": "ask",
  external_directory: "ask",
  webfetch: "deny",
  websearch: "deny",
}

type ForgeKitWorkflowSkillsConfig = {
  sources: Array<{
    path: string
    recursive: boolean
  }>
}

export function isForgeKitWorkflowEnabled(pluginConfig: OhMyOpenCodeConfig): boolean {
  return isForgeKitWorkflowConfigEnabled(pluginConfig)
}

export function areForgeKitWorkflowSkillsEnabled(pluginConfig: OhMyOpenCodeConfig): boolean {
  return areForgeKitWorkflowSkillsConfigured(pluginConfig)
}

export function createForgeKitWorkflowSkillsConfig(
  pluginConfig: OhMyOpenCodeConfig,
): ForgeKitWorkflowSkillsConfig | undefined {
  if (!areForgeKitWorkflowSkillsEnabled(pluginConfig)) return undefined

  return {
    sources: [
      {
        path: getForgeKitWorkflowSkillsPath(),
        recursive: true,
      },
    ],
  }
}

export function loadForgeKitWorkflowAgentSource(
  pluginConfig: OhMyOpenCodeConfig,
): AgentSourceMap {
  if (!isForgeKitWorkflowEnabled(pluginConfig)) return {}

  const prompt = readFileSync(getForgeKitWorkflowPatchAgentPath(), "utf8")
  const compatibilityOverride = pluginConfig.agents?.[FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID]
  const forgeKitOverride = pluginConfig.agents?.[FORGEKIT_PATCH_AGENT_ID]

  return {
    [FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID]: {
      ...compatibilityOverride,
      name: FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
      description:
        compatibilityOverride?.description ??
        "ForgeKit compatibility patch builder for structured verified patch packaging.",
      mode: "primary",
      prompt,
      permission: FORGEKIT_PATCH_BUILDER_PERMISSION,
    } as Record<string, unknown>,
    ...(pluginConfig.forgekit?.enabled === true
      ? {
          [FORGEKIT_PATCH_AGENT_ID]: {
            ...forgeKitOverride,
            name: FORGEKIT_PATCH_AGENT_ID,
            description:
              forgeKitOverride?.description ??
              "ForgeKit patch builder for structured open-source change implementation.",
            mode: "primary",
            prompt,
            permission: FORGEKIT_PATCH_BUILDER_PERMISSION,
          } as Record<string, unknown>,
        }
      : {}),
  }
}
