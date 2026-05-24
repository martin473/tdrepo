import { z } from "zod";

export const payoutStatusSchema = z.enum(["not_started", "pending", "active", "restricted"]);

export type PayoutStatus = z.infer<typeof payoutStatusSchema>;

export const stripeAccountSnapshotSchema = z.object({
  id: z.string(),
  charges_enabled: z.boolean(),
  payouts_enabled: z.boolean(),
  details_submitted: z.boolean(),
  requirements: z
    .object({
      disabled_reason: z.string().nullable().optional(),
    })
    .optional(),
});

export type StripeAccountSnapshot = z.infer<typeof stripeAccountSnapshotSchema>;
