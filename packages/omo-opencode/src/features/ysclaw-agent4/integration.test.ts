import { describe, expect, test } from "bun:test"

import {
  areForgeKitWorkflowSkillsEnabled,
  createForgeKitWorkflowSkillsConfig,
  isForgeKitWorkflowEnabled,
  loadForgeKitWorkflowAgentSource,
} from "../forgekit-workflow/integration"
import {
  createYsclawAgent4SkillsConfig,
  isYsclawAgent4Enabled,
  isYsclawAgent4SkillsEnabled,
  loadYsclawAgent4AgentSource,
} from "./integration"

describe("ysclaw-agent4 integration compatibility shim", () => {
  test("re-exports legacy integration aliases from ForgeKit workflow integration", () => {
    expect(isYsclawAgent4Enabled).toBe(isForgeKitWorkflowEnabled)
    expect(isYsclawAgent4SkillsEnabled).toBe(areForgeKitWorkflowSkillsEnabled)
    expect(createYsclawAgent4SkillsConfig).toBe(createForgeKitWorkflowSkillsConfig)
    expect(loadYsclawAgent4AgentSource).toBe(loadForgeKitWorkflowAgentSource)
  })
})
