import { describe, expect, test } from "bun:test"

import {
  createForgeKitWorkflowBootstrapState,
  injectForgeKitWorkflowBootstrap,
  FORGEKIT_WORKFLOW_BOOTSTRAP_MARKER,
} from "../../forgekit-workflow/runtime/bootstrap"
import {
  FORGEKIT_WORKFLOW_AUTONOMY_CHAT_HOOKS,
  FORGEKIT_WORKFLOW_AUTONOMY_EVENT_HOOKS,
  isForgeKitWorkflowAgentName,
  isForgeKitWorkflowAutonomySuppressionEnabled,
  shouldSuppressForgeKitWorkflowChatHook,
  shouldSuppressForgeKitWorkflowEventHook,
} from "../../forgekit-workflow/runtime/hook-policy"
import {
  createYsclawAgent4BootstrapState,
  injectYsclawAgent4Bootstrap,
  YSCLAW_AGENT4_BOOTSTRAP_MARKER,
} from "./bootstrap"
import {
  YSCLAW_AGENT4_AUTONOMY_CHAT_HOOKS,
  YSCLAW_AGENT4_AUTONOMY_EVENT_HOOKS,
  isYsclawAgent4AgentName,
  isYsclawAgent4AutonomySuppressionEnabled,
  shouldSuppressYsclawAgent4ChatHook,
  shouldSuppressYsclawAgent4EventHook,
} from "./hook-policy"

describe("ysclaw-agent4 runtime compatibility shims", () => {
  test("re-export bootstrap compatibility aliases from ForgeKit runtime", () => {
    expect(YSCLAW_AGENT4_BOOTSTRAP_MARKER).toBe(FORGEKIT_WORKFLOW_BOOTSTRAP_MARKER)
    expect(createYsclawAgent4BootstrapState).toBe(createForgeKitWorkflowBootstrapState)
    expect(injectYsclawAgent4Bootstrap).toBe(injectForgeKitWorkflowBootstrap)
  })

  test("re-export hook-policy compatibility aliases from ForgeKit runtime", () => {
    expect(YSCLAW_AGENT4_AUTONOMY_CHAT_HOOKS).toBe(FORGEKIT_WORKFLOW_AUTONOMY_CHAT_HOOKS)
    expect(YSCLAW_AGENT4_AUTONOMY_EVENT_HOOKS).toBe(FORGEKIT_WORKFLOW_AUTONOMY_EVENT_HOOKS)
    expect(isYsclawAgent4AgentName).toBe(isForgeKitWorkflowAgentName)
    expect(isYsclawAgent4AutonomySuppressionEnabled).toBe(isForgeKitWorkflowAutonomySuppressionEnabled)
    expect(shouldSuppressYsclawAgent4ChatHook).toBe(shouldSuppressForgeKitWorkflowChatHook)
    expect(shouldSuppressYsclawAgent4EventHook).toBe(shouldSuppressForgeKitWorkflowEventHook)
  })
})
