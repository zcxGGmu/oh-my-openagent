import { existsSync, readFileSync } from "node:fs"
import { describe, expect, test } from "bun:test"
import {
  FORGEKIT_TRIAGE_PROMPT_NAME,
  getForgeKitTriagePromptPath,
} from "./resources"

describe("ForgeKit Triage Scout resources", () => {
  test("exposes a Triage Scout prompt with the expected open-source workflow contract", () => {
    const promptPath = getForgeKitTriagePromptPath()

    expect(FORGEKIT_TRIAGE_PROMPT_NAME).toBe("triage-scout")
    expect(existsSync(promptPath)).toBe(true)

    const prompt = readFileSync(promptPath, "utf8")
    expect(prompt).toContain("Triage Scout")
    expect(prompt).toContain(".forgekit/work/<issue-id>/")
    expect(prompt).toContain(".forgekit/work/manifest.json")
    expect(prompt).toContain("issue_source_load")
    expect(prompt).toContain("issue_scout_run")
    expect(prompt).toContain("Reproducer")
    expect(prompt).toContain("PatchBuilder")
    expect(prompt).toContain("Verifier")
    expect(prompt).toContain("Reviewer")
  })
})
