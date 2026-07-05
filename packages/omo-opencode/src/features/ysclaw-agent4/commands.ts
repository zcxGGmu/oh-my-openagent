import { existsSync, readFileSync } from "node:fs"
import type { CommandDefinition } from "../claude-code-command-loader"
import {
  YSCLAW_AGENT4_AGENT_ID,
  YSCLAW_AGENT4_COMMAND_NAMES,
  YSCLAW_AGENT4_LIFECYCLE_COMMAND_NAMES,
  getYsclawAgent4CommandPath,
} from "./resources"

function readCommandTemplate(commandName: string): string {
  const commandPath = getYsclawAgent4CommandPath(commandName)
  if (existsSync(commandPath)) {
    return readFileSync(commandPath, "utf8")
  }

  return `Load and follow the \`${commandName}\` skill for this Agent4 / Comet lifecycle phase.

<user-task>
$ARGUMENTS
</user-task>`
}

function createCommand(commandName: string): CommandDefinition {
  const template = readCommandTemplate(commandName)
  return {
    name: commandName,
    description: `(agent4) ${commandName}`,
    agent: commandName === "ysclaw-agent4" ? YSCLAW_AGENT4_AGENT_ID : undefined,
    template,
  }
}

export function loadYsclawAgent4Commands(): Record<string, CommandDefinition> {
  const commands: Record<string, CommandDefinition> = {}
  for (const commandName of [
    ...YSCLAW_AGENT4_COMMAND_NAMES,
    ...YSCLAW_AGENT4_LIFECYCLE_COMMAND_NAMES,
  ]) {
    commands[commandName] = createCommand(commandName)
  }
  return commands
}
