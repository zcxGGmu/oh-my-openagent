/// <reference types="bun-types" />

import { existsSync } from "node:fs"
import { describe, expect, test } from "bun:test"
import {
  FORGEKIT_COMPATIBILITY_COMMAND_NAMES,
  FORGEKIT_COMPATIBILITY_COMMAND_TARGETS,
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
  FORGEKIT_WORKFLOW_SCHEMA_NAMES,
  FORGEKIT_WORKFLOW_SKILL_NAMES,
  getForgeKitWorkflowPatchAgentPath,
  getForgeKitWorkflowSchemaPath,
  getForgeKitWorkflowSkillsPath,
  getForgeKitWorkflowToolPath,
} from "./resources"
import {
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID as ADAPTER_COMPATIBILITY_PATCH_AGENT_ID,
  getForgeKitCompatibilityPatchAgentPath,
} from "./compatibility-assets"

describe("ForgeKit workflow resources facade", () => {
  test("exposes ForgeKit-named accessors while preserving compatibility assets", () => {
    expect(FORGEKIT_PATCH_AGENT_ID).toBe("forgekit-patch-builder")
    expect(FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID).toBe("ysclaw-agent4-patch")
    expect(FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID).toBe(ADAPTER_COMPATIBILITY_PATCH_AGENT_ID)
    expect(FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch).toBe("ysclaw-agent4")
    expect(FORGEKIT_COMPATIBILITY_COMMAND_NAMES).toContain(FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch)

    expect(existsSync(getForgeKitWorkflowPatchAgentPath())).toBe(true)
    expect(getForgeKitWorkflowPatchAgentPath()).toBe(getForgeKitCompatibilityPatchAgentPath())
    expect(existsSync(getForgeKitWorkflowToolPath())).toBe(true)
    expect(existsSync(getForgeKitWorkflowSkillsPath())).toBe(true)

    for (const schemaName of FORGEKIT_WORKFLOW_SCHEMA_NAMES) {
      expect(existsSync(getForgeKitWorkflowSchemaPath(schemaName))).toBe(true)
    }

    for (const skillName of FORGEKIT_WORKFLOW_SKILL_NAMES) {
      expect(existsSync(`${getForgeKitWorkflowSkillsPath()}/${skillName}/SKILL.md`)).toBe(true)
    }
  })
})
