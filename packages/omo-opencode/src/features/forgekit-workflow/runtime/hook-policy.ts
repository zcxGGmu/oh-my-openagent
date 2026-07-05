import type { OhMyOpenCodeConfig } from "../../../config"
import { getSessionAgent } from "../../claude-code-session-state"
import {
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
} from "../resources"
import { isForgeKitWorkflowAutonomySuppressionConfigured } from "../config"

export const FORGEKIT_WORKFLOW_AUTONOMY_EVENT_HOOKS = new Set([
  "backgroundNotificationHook",
  "todoContinuationEnforcer",
  "unstableAgentBabysitter",
  "atlasHook",
  "autoSlashCommand",
])

export const FORGEKIT_WORKFLOW_AUTONOMY_CHAT_HOOKS = new Set([
  "backgroundNotificationHook",
  "autoSlashCommand",
])

export function isForgeKitWorkflowAutonomySuppressionEnabled(
  pluginConfig: OhMyOpenCodeConfig | undefined,
): boolean {
  return isForgeKitWorkflowAutonomySuppressionConfigured(pluginConfig)
}

export function isForgeKitWorkflowAgentName(agentName: string | undefined): boolean {
  return agentName === FORGEKIT_PATCH_AGENT_ID ||
    agentName === FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID
}

export function isForgeKitWorkflowSession(sessionID: string | undefined): boolean {
  return sessionID !== undefined && isForgeKitWorkflowAgentName(getSessionAgent(sessionID))
}

export function shouldSuppressForgeKitWorkflowChatHook(args: {
  pluginConfig?: OhMyOpenCodeConfig
  agentName?: string
  hookName: string
}): boolean {
  return isForgeKitWorkflowAutonomySuppressionEnabled(args.pluginConfig) &&
    isForgeKitWorkflowAgentName(args.agentName) &&
    FORGEKIT_WORKFLOW_AUTONOMY_CHAT_HOOKS.has(args.hookName)
}

export function shouldSuppressForgeKitWorkflowEventHook(args: {
  pluginConfig?: OhMyOpenCodeConfig
  sessionID?: string
  hookName: string
}): boolean {
  return isForgeKitWorkflowAutonomySuppressionEnabled(args.pluginConfig) &&
    isForgeKitWorkflowSession(args.sessionID) &&
    FORGEKIT_WORKFLOW_AUTONOMY_EVENT_HOOKS.has(args.hookName)
}
