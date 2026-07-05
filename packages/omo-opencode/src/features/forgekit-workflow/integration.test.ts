/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { OhMyOpenCodeConfig } from "../../config"
import {
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
} from "./resources"
import {
  createForgeKitWorkflowSkillsConfig,
  isForgeKitWorkflowEnabled,
  loadForgeKitWorkflowAgentSource,
} from "./integration"

describe("ForgeKit workflow integration facade", () => {
  test("loads ForgeKit patch-builder sources when ForgeKit is enabled", () => {
    const pluginConfig = {
      forgekit: {
        enabled: true,
      },
    } as OhMyOpenCodeConfig

    const agents = loadForgeKitWorkflowAgentSource(pluginConfig)
    const skillsConfig = createForgeKitWorkflowSkillsConfig(pluginConfig)

    expect(isForgeKitWorkflowEnabled(pluginConfig)).toBe(true)
    expect(agents[FORGEKIT_PATCH_AGENT_ID]).toMatchObject({
      name: FORGEKIT_PATCH_AGENT_ID,
      mode: "primary",
      permission: {
        edit: "ask",
        websearch: "deny",
      },
    })
    expect(agents[FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID]).toMatchObject({
      name: FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
      mode: "primary",
    })
    expect(skillsConfig?.sources[0]?.recursive).toBe(true)
  })
})
