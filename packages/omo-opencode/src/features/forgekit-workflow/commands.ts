import { existsSync, readFileSync } from "node:fs"
import type { CommandDefinition } from "../claude-code-command-loader"
import { loadForgeKitCompatibilityCommandBundle } from "./compatibility-assets"
import {
  FORGEKIT_COMMAND_ALIASES,
  FORGEKIT_COMPATIBILITY_COMMAND_TARGETS,
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
  FORGEKIT_TRIAGE_COMMAND_NAMES,
  getForgeKitWorkflowCommandPath,
} from "./resources"

function readForgeKitCommandTemplate(commandName: string): string {
  const commandPath = getForgeKitWorkflowCommandPath(commandName)
  if (existsSync(commandPath)) {
    return readFileSync(commandPath, "utf8")
  }

  return `Load and follow the \`${commandName}\` skill for this ForgeKit workflow phase.

<user-task>
$ARGUMENTS
</user-task>`
}

function createCompatibilityBackedCommand(commandName: string): CommandDefinition {
  const template = readForgeKitCommandTemplate(commandName)
  return {
    name: commandName,
    description: `(ForgeKit compatibility target) ${commandName}`,
    agent: commandName === FORGEKIT_COMPATIBILITY_COMMAND_TARGETS.patch
      ? FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID
      : undefined,
    template,
  }
}

function createForgeKitAliasCommand(
  aliasName: string,
  targetCommandName: string,
): CommandDefinition {
  const target = createCompatibilityBackedCommand(targetCommandName)
  return {
    ...target,
    name: aliasName,
    description: `(ForgeKit) ${aliasName} -> ${targetCommandName}`,
    agent: aliasName === "forgekit" ? FORGEKIT_PATCH_AGENT_ID : target.agent,
  }
}

function createForgeKitTriageCommand(commandName: string): CommandDefinition {
  return {
    name: commandName,
    description: `(ForgeKit) ${commandName} - collect unresolved issues and create handoff bundles`,
    template: readForgeKitCommandTemplate(`forgekit-${commandName}`),
  }
}

export function loadForgeKitWorkflowCommands(): Record<string, CommandDefinition> {
  const commands: Record<string, CommandDefinition> = {}
  for (const commandName of FORGEKIT_TRIAGE_COMMAND_NAMES) {
    commands[commandName] = createForgeKitTriageCommand(commandName)
  }
  for (const [aliasName, targetCommandName] of Object.entries(FORGEKIT_COMMAND_ALIASES)) {
    commands[aliasName] = createForgeKitAliasCommand(aliasName, targetCommandName)
  }
  return commands
}

export function loadForgeKitCompatibilityCommands(): Record<string, CommandDefinition> {
  return loadForgeKitCompatibilityCommandBundle()
}
