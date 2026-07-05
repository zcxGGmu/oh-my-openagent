import { describe, expect, test } from "bun:test"

import {
  FORGEKIT_ARTIFACT_ROOT_DEFAULT,
  FORGEKIT_ARTIFACT_ROOT_TEMPLATE,
  FORGEKIT_CHANGE_STATE_FILE,
  FORGEKIT_CHANGE_STATE_PATH_TEMPLATE,
  FORGEKIT_COMPATIBILITY_ARTIFACT_STORAGE_FORMAT,
  FORGEKIT_COMPATIBILITY_STATE_STORAGE_FORMAT,
  formatForgeKitArtifactRoot,
} from "./protocol"

describe("ForgeKit protocol naming facade", () => {
  test("exposes compatibility-backed state and artifact paths under ForgeKit names", () => {
    expect(FORGEKIT_ARTIFACT_ROOT_DEFAULT).toBe(".yuan-sheng")
    expect(FORGEKIT_ARTIFACT_ROOT_TEMPLATE).toBe(".yuan-sheng/<change-name>/")
    expect(FORGEKIT_CHANGE_STATE_FILE).toBe(".comet.yaml")
    expect(FORGEKIT_CHANGE_STATE_PATH_TEMPLATE).toBe("openspec/changes/<change-name>/.comet.yaml")
    expect(FORGEKIT_COMPATIBILITY_ARTIFACT_STORAGE_FORMAT).toContain("ForgeKit compatibility")
    expect(FORGEKIT_COMPATIBILITY_STATE_STORAGE_FORMAT).toContain("ForgeKit compatibility")
  })

  test("formats custom and blank artifact roots without leaking implementation names", () => {
    expect(formatForgeKitArtifactRoot(".forgekit-artifacts")).toBe(".forgekit-artifacts/<change-name>/")
    expect(formatForgeKitArtifactRoot("  ")).toBe(".yuan-sheng/<change-name>/")
  })
})
