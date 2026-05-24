import { describe, expect, it } from "vitest";

import { listingDraftSchema, listingPublishSchema } from "@/modules/listings/schemas";

describe("listingPublishSchema", () => {
  const base = {
    title: "Audio Reactive Pack",
    description: "Cool tox",
    priceCents: 1000,
    categoryId: "00000000-0000-0000-0000-000000000001",
    tdVersion: "2023.12000",
    tags: ["audio-reactive"],
  };

  it("accepts valid publish payload", () => {
    expect(listingPublishSchema.safeParse(base).success).toBe(true);
  });

  it("rejects paid price below $1", () => {
    expect(listingPublishSchema.safeParse({ ...base, priceCents: 50 }).success).toBe(false);
  });

  it("allows free listings at $0", () => {
    expect(listingPublishSchema.safeParse({ ...base, priceCents: 0 }).success).toBe(true);
  });

  it("requires at least one tag to publish", () => {
    expect(listingPublishSchema.safeParse({ ...base, tags: [] }).success).toBe(false);
  });

  it("rejects more than 13 tags", () => {
    const tags = Array.from({ length: 14 }, (_, i) => `tag-${i}`);
    expect(listingDraftSchema.safeParse({ ...base, tags }).success).toBe(false);
  });
});
