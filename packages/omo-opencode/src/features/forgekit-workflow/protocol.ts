export const FORGEKIT_ARTIFACT_ROOT_DEFAULT = ".yuan-sheng"
export const FORGEKIT_ARTIFACT_ROOT_TEMPLATE = `${FORGEKIT_ARTIFACT_ROOT_DEFAULT}/<change-name>/`
export const FORGEKIT_CHANGE_STATE_FILE = ".comet.yaml"
export const FORGEKIT_CHANGE_STATE_PATH_TEMPLATE = `openspec/changes/<change-name>/${FORGEKIT_CHANGE_STATE_FILE}`
export const FORGEKIT_COMPATIBILITY_ARTIFACT_STORAGE_FORMAT = "ForgeKit compatibility artifact storage"
export const FORGEKIT_COMPATIBILITY_STATE_STORAGE_FORMAT = "ForgeKit compatibility state storage"

export function formatForgeKitArtifactRoot(root: string | undefined): string {
  const artifactRoot = root?.trim() || FORGEKIT_ARTIFACT_ROOT_DEFAULT
  return `${artifactRoot}/<change-name>/`
}
