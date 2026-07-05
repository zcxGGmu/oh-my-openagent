/// <reference types="bun-types" />

import { existsSync } from "node:fs"
import { describe, expect, test } from "bun:test"
import {
  YSCLAW_AGENT4_AGENT_ID,
  YSCLAW_AGENT4_COMMAND_NAMES,
  YSCLAW_AGENT4_SCHEMA_NAMES,
  YSCLAW_AGENT4_SKILL_NAMES,
  getYsclawAgent4AgentPath,
  getYsclawAgent4CommandPath,
  getYsclawAgent4SchemaPath,
  getYsclawAgent4SkillsPath,
  getYsclawAgent4ToolPath,
} from "./resources"

describe("ysclaw Agent4 bundled resources", () => {
  test("bundles the Agent4 patch agent, primary commands, schemas, tool, and core skills", () => {
    expect(YSCLAW_AGENT4_AGENT_ID).toBe("ysclaw-agent4-patch")
    expect(existsSync(getYsclawAgent4AgentPath())).toBe(true)
    expect(existsSync(getYsclawAgent4ToolPath())).toBe(true)
    expect(existsSync(getYsclawAgent4SkillsPath())).toBe(true)

    for (const commandName of YSCLAW_AGENT4_COMMAND_NAMES) {
      expect(existsSync(getYsclawAgent4CommandPath(commandName))).toBe(true)
    }

    for (const schemaName of YSCLAW_AGENT4_SCHEMA_NAMES) {
      expect(existsSync(getYsclawAgent4SchemaPath(schemaName))).toBe(true)
    }

    for (const skillName of YSCLAW_AGENT4_SKILL_NAMES) {
      expect(existsSync(`${getYsclawAgent4SkillsPath()}/${skillName}/SKILL.md`)).toBe(true)
    }
  })
})
