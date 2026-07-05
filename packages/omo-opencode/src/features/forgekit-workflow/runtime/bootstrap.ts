import type { Message, Part } from "@opencode-ai/sdk"

import type { OhMyOpenCodeConfig } from "../../../config"
import {
  FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID,
  FORGEKIT_PATCH_AGENT_ID,
} from "../resources"
import {
  FORGEKIT_ARTIFACT_ROOT_DEFAULT,
  FORGEKIT_CHANGE_STATE_FILE,
  FORGEKIT_COMPATIBILITY_ARTIFACT_STORAGE_FORMAT,
  FORGEKIT_COMPATIBILITY_STATE_STORAGE_FORMAT,
  formatForgeKitArtifactRoot,
} from "../protocol"
import {
  getForgeKitWorkflowArtifactRoot,
  isForgeKitWorkflowBootstrapConfigured,
} from "../config"

export const FORGEKIT_WORKFLOW_BOOTSTRAP_MARKER = "FORGEKIT_WORKFLOW_BOOTSTRAP"
const LEGACY_BOOTSTRAP_MARKER = "YSCLAW_AGENT4_BOOTSTRAP"

type MessageWithParts = {
  info: Message
  parts: Part[]
}

type BootstrapOutput = {
  messages: MessageWithParts[]
}

type UserMessageInfo = Extract<Message, { role: "user" }>

export type ForgeKitWorkflowBootstrapState = {
  injectedSessionIDs: Set<string>
}

export function createForgeKitWorkflowBootstrapState(): ForgeKitWorkflowBootstrapState {
  return {
    injectedSessionIDs: new Set(),
  }
}

function isForgeKitWorkflowBootstrapEnabled(pluginConfig: OhMyOpenCodeConfig | undefined): boolean {
  return isForgeKitWorkflowBootstrapConfigured(pluginConfig)
}

function isForgeKitWorkflowUserMessage(message: MessageWithParts): message is MessageWithParts & {
  info: UserMessageInfo
} {
  return message.info.role === "user" &&
    (message.info.agent === FORGEKIT_PATCH_AGENT_ID ||
      message.info.agent === FORGEKIT_COMPATIBILITY_PATCH_AGENT_ID)
}

function findFirstForgeKitWorkflowUserMessage(messages: MessageWithParts[]): MessageWithParts & {
  info: UserMessageInfo
} | undefined {
  for (const message of messages) {
    if (isForgeKitWorkflowUserMessage(message)) {
      return message
    }
  }

  return undefined
}

function textPartContainsBootstrapMarker(part: Part): boolean {
  return part.type === "text" &&
    typeof (part as { text?: unknown }).text === "string" &&
    ((part as { text: string }).text.includes(FORGEKIT_WORKFLOW_BOOTSTRAP_MARKER) ||
      (part as { text: string }).text.includes(LEGACY_BOOTSTRAP_MARKER))
}

function outputAlreadyContainsBootstrap(output: BootstrapOutput): boolean {
  return output.messages.some((message) => message.parts.some(textPartContainsBootstrapMarker))
}

function buildBootstrapText(root: string): string {
  const artifactRoot = formatForgeKitArtifactRoot(root)

  return [
    `[${FORGEKIT_WORKFLOW_BOOTSTRAP_MARKER}]`,
    "ForgeKit operational contract:",
    "- Artifact chain: RootCauseBlueprint -> PatchPlan -> PatchCandidate -> PatchRegressionResult -> VerifiedPatchPackage.",
    `- Repository facts live under ${artifactRoot}; do not use .omo as the ForgeKit fact source.`,
    `- ${FORGEKIT_COMPATIBILITY_ARTIFACT_STORAGE_FORMAT}: keep existing artifact paths stable for compatibility.`,
    `- ForgeKit change-state file: ${FORGEKIT_CHANGE_STATE_FILE} (${FORGEKIT_COMPATIBILITY_STATE_STORAGE_FORMAT}).`,
    "- Confirm the PatchPlan before editing implementation code.",
    "- Regression evidence is required before packaging or claiming completion.",
    "- Fail closed when required artifacts, schema validation, or canonical paths are missing.",
  ].join("\n")
}

function createBootstrapMessage(target: UserMessageInfo, root: string): MessageWithParts {
  const sessionID = target.sessionID ?? ""
  const messageIDBase = target.id ?? (sessionID || "forgekit_workflow")
  const messageID = `${messageIDBase}_bootstrap`
  const model = target.model ?? {
    providerID: "internal",
    modelID: "forgekit-workflow-bootstrap",
  }

  return {
    info: {
      id: messageID,
      sessionID,
      role: "user",
      time: { created: Date.now() },
      agent: target.agent,
      model,
      ...(target.system ? { system: target.system } : {}),
      ...(target.tools ? { tools: target.tools } : {}),
    },
    parts: [
      {
        id: `${messageID}_text`,
        sessionID,
        messageID,
        type: "text",
        text: buildBootstrapText(root),
        synthetic: true,
      },
    ],
  }
}

export function injectForgeKitWorkflowBootstrap(args: {
  pluginConfig?: OhMyOpenCodeConfig
  state: ForgeKitWorkflowBootstrapState
  output: BootstrapOutput
}): void {
  if (!isForgeKitWorkflowBootstrapEnabled(args.pluginConfig)) {
    return
  }

  if (outputAlreadyContainsBootstrap(args.output)) {
    return
  }

  const target = findFirstForgeKitWorkflowUserMessage(args.output.messages)
  if (!target) {
    return
  }

  const sessionID = target.info.sessionID
  if (sessionID && args.state.injectedSessionIDs.has(sessionID)) {
    return
  }

  if (sessionID) {
    args.state.injectedSessionIDs.add(sessionID)
  }
  args.output.messages.unshift(createBootstrapMessage(
    target.info,
    getForgeKitWorkflowArtifactRoot(args.pluginConfig),
  ))
}
