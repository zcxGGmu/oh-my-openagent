import type { CreatedHooks } from "../create-hooks";
import type { OhMyOpenCodeConfig } from "../config";
import { shouldSuppressForgeKitWorkflowEventHook } from "../features/forgekit-workflow/runtime/hook-policy";
import { log } from "../shared/logger";
import { resolveMessageEventSessionID, resolveSessionEventID } from "../shared/event-session-id";
import { isRecord } from "./event-error-utils";
import type { EventInput, EventHookRunner } from "./event-types";

export function getEventSessionID(input: EventInput): string | undefined {
  const properties = input.event.properties;
  if (input.event.type.startsWith("session.")) {
    return resolveSessionEventID(properties);
  }
  if (input.event.type.startsWith("message.") || input.event.type.startsWith("tool.")) {
    return resolveMessageEventSessionID(properties);
  }
  const record: Record<string, unknown> | undefined = isRecord(properties) ? properties : undefined;
  const sessionID = record?.sessionID;
  return typeof sessionID === "string" && sessionID.length > 0 ? sessionID : undefined;
}

export function createEventHookRunner(): EventHookRunner {
  return async (hookName, handler, input): Promise<void> => {
    if (!handler) return;

    try {
      await Promise.resolve(handler(input));
    } catch (error) {
      log("[event] hook execution failed", {
        hook: hookName,
        eventType: input.event.type,
        sessionID: getEventSessionID(input),
        error: error instanceof Error ? error : String(error),
      });
    }
  };
}

export function createEventHookDispatcher(
  hooks: CreatedHooks,
  runEventHookSafely: EventHookRunner,
  pluginConfig?: OhMyOpenCodeConfig,
) {
  return async (input: EventInput): Promise<void> => {
    const sessionID = getEventSessionID(input);
    const run = async (
      hookName: string,
      handler: Parameters<EventHookRunner>[1],
    ): Promise<void> => {
      if (shouldSuppressForgeKitWorkflowEventHook({ pluginConfig, sessionID, hookName })) return;
      await runEventHookSafely(hookName, handler, input);
    };

    await runEventHookSafely("autoUpdateChecker", hooks.autoUpdateChecker?.event, input);
    await runEventHookSafely("codegraphBootstrap", hooks.codegraphBootstrap?.event, input);
    await runEventHookSafely("astGrepSgProvision", hooks.astGrepSgProvision?.event, input);
    await runEventHookSafely("legacyPluginToast", hooks.legacyPluginToast?.event, input);
    await runEventHookSafely("claudeCodeHooks", hooks.claudeCodeHooks?.event, input);
    await run("backgroundNotificationHook", hooks.backgroundNotificationHook?.event);
    await runEventHookSafely("sessionNotification", hooks.sessionNotification, input);
    await run("todoContinuationEnforcer", hooks.todoContinuationEnforcer?.handler);
    await run("unstableAgentBabysitter", hooks.unstableAgentBabysitter?.event);
    await runEventHookSafely("preemptiveCompaction", hooks.preemptiveCompaction?.event, input);
    await runEventHookSafely("directoryAgentsInjector", hooks.directoryAgentsInjector?.event, input);
    await runEventHookSafely("directoryReadmeInjector", hooks.directoryReadmeInjector?.event, input);
    await runEventHookSafely("rulesInjector", hooks.rulesInjector?.event, input);
    await runEventHookSafely("hephaestusAgentsMdInjector", hooks.hephaestusAgentsMdInjector?.event, input);
    await runEventHookSafely("thinkMode", hooks.thinkMode?.event, input);
    await runEventHookSafely(
      "anthropicContextWindowLimitRecovery",
      hooks.anthropicContextWindowLimitRecovery?.event,
      input,
    );
    await runEventHookSafely("runtimeFallback", hooks.runtimeFallback?.event, input);
    await runEventHookSafely("agentUsageReminder", hooks.agentUsageReminder?.event, input);
    await runEventHookSafely("categorySkillReminder", hooks.categorySkillReminder?.event, input);
    await runEventHookSafely("interactiveBashSession", hooks.interactiveBashSession?.event, input);
    await runEventHookSafely("ralphLoop", hooks.ralphLoop?.event, input);
    await runEventHookSafely("stopContinuationGuard", hooks.stopContinuationGuard?.event, input);
    await runEventHookSafely("compactionContextInjector", hooks.compactionContextInjector?.event, input);
    await runEventHookSafely("compactionTodoPreserver", hooks.compactionTodoPreserver?.event, input);
    await runEventHookSafely("writeExistingFileGuard", hooks.writeExistingFileGuard?.event, input);
    await run("atlasHook", hooks.atlasHook?.handler);
    await run("autoSlashCommand", hooks.autoSlashCommand?.event);
  };
}
