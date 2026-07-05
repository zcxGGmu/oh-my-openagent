import { describe, expect, test } from "bun:test"

import { updateSessionAgent, _resetForTesting } from "../features/claude-code-session-state"
import { FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID } from "../features/forgekit-workflow/resources"
import { createEventHookDispatcher } from "./event-hook-dispatcher"
import type { CreatedHooks } from "../create-hooks"
import type { EventInput, EventHookRunner } from "./event-types"

function createHook(handlerName: string, calls: string[]) {
  return {
    event: async () => {
      calls.push(handlerName)
    },
    handler: async () => {
      calls.push(handlerName)
    },
  } as never
}

describe("createEventHookDispatcher ForgeKit compatibility gating", () => {
  test("skips autonomy event hooks for ForgeKit compatibility sessions while preserving safety hooks", async () => {
    //#given
    _resetForTesting()
    updateSessionAgent("ses_forgekit_compat", FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID)
    const calls: string[] = []
    const hooks = {
      backgroundNotificationHook: createHook("backgroundNotificationHook", calls),
      todoContinuationEnforcer: createHook("todoContinuationEnforcer", calls),
      atlasHook: createHook("atlasHook", calls),
      autoSlashCommand: createHook("autoSlashCommand", calls),
      rulesInjector: createHook("rulesInjector", calls),
      writeExistingFileGuard: createHook("writeExistingFileGuard", calls),
      stopContinuationGuard: createHook("stopContinuationGuard", calls),
    } as CreatedHooks
    const runner: EventHookRunner = async (_name, handler, input) => {
      await Promise.resolve(handler?.(input))
    }
    const dispatcher = createEventHookDispatcher(hooks, runner, {
      agent4: {
        enabled: true,
        disable_conflicting_autonomy_hooks: true,
      },
    } as never)
    const input: EventInput = {
      event: {
        type: "session.idle",
        properties: { sessionID: "ses_forgekit_compat" },
      },
    }

    //#when
    await dispatcher(input)

    //#then
    expect(calls).toEqual([
      "rulesInjector",
      "stopContinuationGuard",
      "writeExistingFileGuard",
    ])
  })

  test("runs autonomy event hooks for non-ForgeKit sessions", async () => {
    //#given
    _resetForTesting()
    updateSessionAgent("ses_regular", "sisyphus")
    const calls: string[] = []
    const hooks = {
      backgroundNotificationHook: createHook("backgroundNotificationHook", calls),
      todoContinuationEnforcer: createHook("todoContinuationEnforcer", calls),
      atlasHook: createHook("atlasHook", calls),
      autoSlashCommand: createHook("autoSlashCommand", calls),
      rulesInjector: createHook("rulesInjector", calls),
      writeExistingFileGuard: createHook("writeExistingFileGuard", calls),
      stopContinuationGuard: createHook("stopContinuationGuard", calls),
    } as CreatedHooks
    const runner: EventHookRunner = async (_name, handler, input) => {
      await Promise.resolve(handler?.(input))
    }
    const dispatcher = createEventHookDispatcher(hooks, runner)

    //#when
    await dispatcher({
      event: {
        type: "session.idle",
        properties: { sessionID: "ses_regular" },
      },
    })

    //#then
    expect(calls).toEqual([
      "backgroundNotificationHook",
      "todoContinuationEnforcer",
      "rulesInjector",
      "stopContinuationGuard",
      "writeExistingFileGuard",
      "atlasHook",
      "autoSlashCommand",
    ])
  })
})
