import { describe, expect, it } from "vitest";

import { buildListingSlug } from "@/modules/listings/repository";

describe("buildListingSlug", () => {
  it("slugifies titles", () => {
    expect(buildListingSlug("My Cool TOX!")).toBe("my-cool-tox");
  });
});
