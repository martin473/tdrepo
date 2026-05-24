import { z } from "zod";

export const sortOptions = ["newest", "price_asc", "price_desc", "title"] as const;

const dollarToCents = (v: unknown) => {
  if (v === "" || v === undefined || v === null) return undefined;
  const n = Number(v);
  if (Number.isNaN(n)) return undefined;
  return Math.round(n * 100);
};

const emptyToUndefined = (v: unknown) => {
  if (v === "" || v === undefined || v === null) return undefined;
  return v;
};

export const browseParamsSchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().max(200).optional()),
  category: z.preprocess(emptyToUndefined, z.string().max(80).optional()),
  tag: z.preprocess(emptyToUndefined, z.string().max(50).optional()),
  minPrice: z.preprocess(dollarToCents, z.number().int().min(0).optional()),
  maxPrice: z.preprocess(dollarToCents, z.number().int().min(0).optional()),
  free: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
  sort: z.enum(sortOptions).default("newest"),
});

export type BrowseParams = z.infer<typeof browseParamsSchema>;

export function parseBrowseSearchParams(
  params: Record<string, string | string[] | undefined>,
): BrowseParams {
  const get = (key: string) => {
    const v = params[key];
    return Array.isArray(v) ? v[0] : v;
  };

  return browseParamsSchema.parse({
    q: get("q"),
    category: get("category"),
    tag: get("tag"),
    minPrice: get("minPrice"),
    maxPrice: get("maxPrice"),
    free: get("free"),
    sort: get("sort") ?? "newest",
  });
}

export function buildSearchVector(input: {
  title: string;
  description: string;
  tags: string[];
  sellerUsername?: string;
}): string {
  return [input.title, input.description, input.sellerUsername, ...input.tags]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}
