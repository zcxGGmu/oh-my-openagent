/// <reference path="../../../../../bun-test.d.ts" />

import { afterEach, beforeEach, describe, test, expect } from "bun:test"
import { loadBuiltinCommands } from "./commands"
import { HANDOFF_TEMPLATE } from "./templates/handoff"
import { REFACTOR_TEMPLATE } from "./templates/refactor"
import { REMOVE_AI_SLOPS_TEMPLATE } from "./templates/remove-ai-slops"
import type { BuiltinCommandName } from "./types"
import { _resetForTesting, registerAgentName } from "../claude-code-session-state"
import {
  FORGEKIT_COMMAND_ALIASES,
  FORGEKIT_COMPATIBILITY_COMMAND_NAMES,
  FORGEKIT_COMPATIBILITY_COMMAND_TARGETS,
  FORGEKIT_COMPATIBILITY_LIFECYCLE_COMMAND_NAMES,
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
  FORGEKIT_TRIAGE_COMMAND_NAMES,
} from "../forgekit-workflow/resources"

beforeEach(() => {
  _resetForTesting()
})

afterEach(() => {
  _resetForTesting()
})

describe("loadBuiltinCommands", () => {
  test("should include handoff command in loaded commands", () => {
    //#given
    const disabledCommands: BuiltinCommandName[] = []

    //#when
    const commands = loadBuiltinCommands(disabledCommands)

    //#then
    expect(commands.handoff).toBeDefined()
    expect(commands.handoff.name).toBe("handoff")
  })

  test("should exclude handoff when disabled", () => {
    //#given
    const disabledCommands: BuiltinCommandName[] = ["handoff"]

    //#when
    const commands = loadBuiltinCommands(disabledCommands)

    //#then
    expect(commands.handoff).toBeUndefined()
  })

  test("should include handoff template content in command template", () => {
    //#given - no disabled commands

    //#when
    const commands = loadBuiltinCommands()

    //#then
    expect(commands.handoff.template).toContain(HANDOFF_TEMPLATE)
  })

  test("should include session context variables in handoff template", () => {
    //#given - no disabled commands

    //#when
    const commands = loadBuiltinCommands()

    //#then
    expect(commands.handoff.template).toContain("$SESSION_ID")
    expect(commands.handoff.template).toContain("$TIMESTAMP")
    expect(commands.handoff.template).toContain("$ARGUMENTS")
  })

  test("should default start-work to Atlas for static slash-command discovery", () => {
    //#given - no disabled commands

    //#when
    const commands = loadBuiltinCommands()

    //#then
    expect(commands["start-work"].agent).toBe("atlas")
  })

  test("should preassign Sisyphus as the native agent for start-work when command config checks registered agents", () => {
    //#given - no atlas registration

    //#when
    const commands = loadBuiltinCommands(undefined, { useRegisteredAgents: true })

    //#then
    expect(commands["start-work"].agent).toBe("sisyphus")
  })

  test("should preassign Atlas as the native agent for start-work when Atlas is registered", () => {
    //#given
    registerAgentName("atlas")

    //#when
    const commands = loadBuiltinCommands(undefined, { useRegisteredAgents: true })

    //#then
    expect(commands["start-work"].agent).toBe("atlas")
  })
})

describe("loadBuiltinCommands - remove-ai-slops", () => {
  test("should include remove-ai-slops command in loaded commands", () => {
    //#given
    const disabledCommands: BuiltinCommandName[] = []

    //#when
    const commands = loadBuiltinCommands(disabledCommands)

    //#then
    expect(commands["remove-ai-slops"]).toBeDefined()
    expect(commands["remove-ai-slops"].name).toBe("remove-ai-slops")
  })

  test("should exclude remove-ai-slops when disabled", () => {
    //#given
    const disabledCommands: BuiltinCommandName[] = ["remove-ai-slops"]

    //#when
    const commands = loadBuiltinCommands(disabledCommands)

    //#then
    expect(commands["remove-ai-slops"]).toBeUndefined()
  })

  test("should include remove-ai-slops template content in command template", () => {
    //#given - no disabled commands

    //#when
    const commands = loadBuiltinCommands()

    //#then
    expect(commands["remove-ai-slops"].template).toContain(REMOVE_AI_SLOPS_TEMPLATE)
  })
})

describe("REMOVE_AI_SLOPS_TEMPLATE", () => {
  test("should not contain team mode content in the base template", () => {
    //#given - the base template string, which is used when team mode is disabled

    //#when / #then
    expect(REMOVE_AI_SLOPS_TEMPLATE).not.toContain("slop-squad")
    expect(REMOVE_AI_SLOPS_TEMPLATE).not.toContain("team_create")
    expect(REMOVE_AI_SLOPS_TEMPLATE).not.toContain("Team Mode Protocol")
  })
})

describe("loadBuiltinCommands - team mode gating for remove-ai-slops", () => {
  test("should exclude team mode addendum when teamModeEnabled is false", () => {
    //#given - team mode disabled
    const commands = loadBuiltinCommands(undefined, { teamModeEnabled: false })

    //#when / #then
    expect(commands["remove-ai-slops"].template).not.toContain("slop-squad")
    expect(commands["remove-ai-slops"].template).not.toContain("Team Mode Protocol")
  })

  test("should include team mode addendum when teamModeEnabled is true", () => {
    //#given - team mode enabled
    const commands = loadBuiltinCommands(undefined, { teamModeEnabled: true })

    //#when / #then
    expect(commands["remove-ai-slops"].template).toContain("slop-squad")
    expect(commands["remove-ai-slops"].template).toContain("Team Mode Protocol")
  })

  test("should default to team mode disabled when option is omitted", () => {
    //#given - no options passed at all
    const commands = loadBuiltinCommands()

    //#when / #then
    expect(commands["remove-ai-slops"].template).not.toContain("slop-squad")
  })
})

describe("REFACTOR_TEMPLATE", () => {
  test("should not contain team mode content in the base template", () => {
    //#given - the base template string, which is used when team mode is disabled

    //#when / #then
    expect(REFACTOR_TEMPLATE).not.toContain("refactor-squad")
    expect(REFACTOR_TEMPLATE).not.toContain("team_create")
    expect(REFACTOR_TEMPLATE).not.toContain("Team Mode Protocol")
  })
})

describe("loadBuiltinCommands - team mode gating for refactor", () => {
  test("should exclude team mode addendum when teamModeEnabled is false", () => {
    //#given - team mode disabled
    const commands = loadBuiltinCommands(undefined, { teamModeEnabled: false })

    //#when / #then
    expect(commands.refactor.template).not.toContain("refactor-squad")
    expect(commands.refactor.template).not.toContain("Team Mode Protocol")
  })

  test("should include team mode addendum when teamModeEnabled is true", () => {
    //#given - team mode enabled
    const commands = loadBuiltinCommands(undefined, { teamModeEnabled: true })

    //#when / #then
    expect(commands.refactor.template).toContain("refactor-squad")
    expect(commands.refactor.template).toContain("Team Mode Protocol")
  })
})

describe("loadBuiltinCommands - ForgeKit compatibility command gating", () => {
  test("should exclude compatibility commands by default", () => {
    //#given - compatibility command mode is not enabled

    //#when
    const commands = loadBuiltinCommands()

    //#then
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch]).toBeUndefined()
    expect(commands[FORGEKIT_COMPATIBILITY_LIFECYCLE_COMMAND_NAMES[0]]).toBeUndefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_NAMES[1]]).toBeUndefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_NAMES[2]]).toBeUndefined()
  })

  test("should include legacy lifecycle commands when the compatibility flag is enabled", () => {
    //#given - compatibility command mode enabled

    //#when
    const commands = loadBuiltinCommands(undefined, { forgeKitCompatibilityCommandsEnabled: true })

    //#then
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch]).toMatchObject({
      name: FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch,
      agent: FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
    })
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch].template).toContain("RootCauseBlueprint")
    expect(commands[FORGEKIT_COMPATIBILITY_LIFECYCLE_COMMAND_NAMES[0]]).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patchBuild]).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patchVerify]).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patchReview]).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.changeArchive]).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_NAMES[1]]).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_NAMES[2]]).toBeDefined()
  })

  test("should include ForgeKit workflow aliases when ForgeKit mode is enabled", () => {
    //#given - ForgeKit mode enabled

    //#when
    const commands = loadBuiltinCommands(undefined, { forgeKitWorkflowCommandsEnabled: true })

    //#then
    expect(commands.forgekit).toMatchObject({
      name: "forgekit",
      agent: FORGEKIT_PATCH_AGENT_ID,
    })
    expect(commands.forgekit.description).toContain("ForgeKit")
    expect(commands.forgekit.template).toContain("RootCauseBlueprint")
    expect(commands[FORGEKIT_TRIAGE_COMMAND_NAMES[0]]).toMatchObject({
      name: FORGEKIT_TRIAGE_COMMAND_NAMES[0],
    })
    expect(commands[FORGEKIT_TRIAGE_COMMAND_NAMES[0]].agent).toBeUndefined()
    expect(commands[FORGEKIT_TRIAGE_COMMAND_NAMES[0]].template).toContain("issue_source_load")
    expect(commands[FORGEKIT_TRIAGE_COMMAND_NAMES[0]].template).toContain("issue_scout_run")
    expect(commands[FORGEKIT_TRIAGE_COMMAND_NAMES[0]].template).toContain(".forgekit/work/manifest.json")
    expect(commands["spec-plan"]).toBeDefined()
    expect(commands["patch-build"]).toBeDefined()
    expect(commands["patch-verify"]).toBeDefined()
    expect(commands["patch-review"]).toBeDefined()
    expect(commands["change-archive"]).toBeDefined()
    expect(commands.hotfix).toBeDefined()
    expect(commands.tweak).toBeDefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch]).toBeUndefined()
    expect(commands[FORGEKIT_COMPATIBILITY_LIFECYCLE_COMMAND_NAMES[0]]).toBeUndefined()
    expect(commands[FORGEKIT_COMMAND_ALIASES["patch-build"]]).toBeUndefined()
    expect(commands[FORGEKIT_COMPATIBILITY_COMMAND_NAMES[1]]).toBeUndefined()
  })
})
