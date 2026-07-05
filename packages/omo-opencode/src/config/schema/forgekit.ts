import { z } from "zod"

const ForgeKitConfigObjectSchema = z.object({
  enabled: z.boolean().default(false),
  commands: z.boolean().default(true),
  skills: z.boolean().default(true),
  bootstrap: z.boolean().default(true),
  strict_contracts: z.boolean().default(true),
  disable_conflicting_autonomy_hooks: z.boolean().default(true),
  root: z.string().min(1).default(".yuan-sheng"),
  review_required: z.boolean().default(true),
})

export const ForgeKitConfigSchema = z.preprocess(
  (value) => value ?? {},
  ForgeKitConfigObjectSchema,
)

export type ForgeKitConfig = z.infer<typeof ForgeKitConfigSchema>
