import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const FEATURE_ROOT = dirname(fileURLToPath(import.meta.url))

export const FORGEKIT_TRIAGE_PROMPT_NAME = "triage-scout"

export function getForgeKitTriageFeatureRoot(): string {
  return FEATURE_ROOT
}

export function getForgeKitTriagePromptPath(): string {
  return join(FEATURE_ROOT, "prompts", `${FORGEKIT_TRIAGE_PROMPT_NAME}.md`)
}
