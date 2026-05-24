import { z } from "zod";

export const tagSchema = z
  .string()
  .min(1)
  .max(50)
  .regex(/^[a-z0-9-]+$/, "Tags must be lowercase alphanumeric with hyphens");

export const listingDraftSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().max(20_000).default(""),
  priceCents: z.number().int().min(0),
  categoryId: z.string().uuid().optional().nullable(),
  tdVersion: z.string().max(40).optional().nullable(),
  tags: z.array(tagSchema).max(13).default([]),
});

export const listingPublishSchema = listingDraftSchema.superRefine((data, ctx) => {
  if (data.priceCents > 0 && data.priceCents < 100) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Paid listings must be at least $1.00",
      path: ["priceCents"],
    });
  }
  if (data.tags.length < 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "At least one tag is required",
      path: ["tags"],
    });
  }
});

export type ListingDraftInput = z.infer<typeof listingDraftSchema>;
export type ListingPublishInput = z.infer<typeof listingPublishSchema>;
