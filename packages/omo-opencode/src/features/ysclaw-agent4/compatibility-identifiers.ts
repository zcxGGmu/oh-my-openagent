export const COMPATIBILITY_PATCH_AGENT_ID = "ysclaw-agent4-patch"

export const COMPATIBILITY_PRIMARY_COMMAND_NAMES = [
  "ysclaw-agent4",
  "ysclaw-patch-plan",
  "ysclaw-build-patch",
] as const

export const COMPATIBILITY_LIFECYCLE_COMMAND_NAMES = [
  "comet",
  "comet-open",
  "comet-design",
  "comet-build",
  "comet-verify",
  "comet-review",
  "comet-archive",
  "comet-hotfix",
  "comet-tweak",
] as const

export const COMPATIBILITY_SKILL_NAMES = [
  "using-ysclaw-agent4",
  "ysclaw-root-cause-blueprint-reader",
  "ysclaw-patch-plan-writer",
  "ysclaw-regression-verifier",
  "ysclaw-verified-patch-package-writer",
  "comet",
  "comet-build",
  "comet-verify",
] as const

export const COMPATIBILITY_SCHEMA_NAMES = [
  "root-cause-blueprint.schema.json",
  "patch-plan.schema.json",
  "patch-candidate.schema.json",
  "patch-regression-result.schema.json",
  "verified-patch-package.schema.json",
] as const

export const COMPATIBILITY_COMMAND_TARGETS = {
  patch: "ysclaw-agent4",
  specPlan: "comet-design",
  patchBuild: "comet-build",
  patchVerify: "comet-verify",
  patchReview: "comet-review",
  changeArchive: "comet-archive",
  hotfix: "comet-hotfix",
  tweak: "comet-tweak",
} as const

export const COMPATIBILITY_SKILL_TARGETS = {
  workflow: "using-ysclaw-agent4",
  patchPlanWriter: "ysclaw-patch-plan-writer",
  lifecycle: "comet",
  patchBuild: "comet-build",
} as const
