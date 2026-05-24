import { describe, expect, it } from "vitest";

import {
  buildSearchVector,
  parseBrowseSearchParams,
} from "@/modules/search/schemas";

describe("buildSearchVector", () => {
  it("concatenates searchable fields lowercase", () => {
    expect(
      buildSearchVector({
        title: "Audio Reactive",
        description: "Cool patch",
        tags: ["audio", "generative"],
        sellerUsername: "artist1",
      }),
    ).toBe("audio reactive cool patch artist1 audio generative");
  });
});

describe("parseBrowseSearchParams", () => {
  it("parses browse query and converts dollar prices to cents", () => {
    const params = parseBrowseSearchParams({
      q: "waveform",
      minPrice: "5",
      maxPrice: "20",
      sort: "price_asc",
      free: "false",
    });
    expect(params.q).toBe("waveform");
    expect(params.minPrice).toBe(500);
    expect(params.maxPrice).toBe(2000);
    expect(params.sort).toBe("price_asc");
    expect(params.free).toBe("false");
  });

  it("defaults sort to newest", () => {
    expect(parseBrowseSearchParams({}).sort).toBe("newest");
  });

  it("treats empty free filter as unset", () => {
    const params = parseBrowseSearchParams({ q: "ahk", free: "", sort: "newest" });
    expect(params.q).toBe("ahk");
    expect(params.free).toBeUndefined();
  });
});
