import { listCategories } from "@/modules/listings/repository";
import { getDb } from "@/lib/db";
import type { BrowseParams } from "@/modules/search/schemas";

type BrowseFiltersProps = {
  params: BrowseParams;
  basePath?: string;
};

export async function BrowseFilters({ params, basePath = "/browse" }: BrowseFiltersProps) {
  const categories = await listCategories(getDb());

  return (
    <form method="get" action={basePath} className="space-y-4 rounded-lg border border-zinc-800 p-4">
      <div>
        <label className="text-sm text-zinc-400" htmlFor="q">
          Search
        </label>
        <input
          id="q"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Title, tags, seller…"
          className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="text-sm text-zinc-400" htmlFor="category">
          Category
        </label>
        <select
          id="category"
          name="category"
          defaultValue={params.category ?? ""}
          className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-sm text-zinc-400" htmlFor="minPrice">
            Min ($)
          </label>
          <input
            id="minPrice"
            name="minPrice"
            type="number"
            min={0}
            defaultValue={params.minPrice !== undefined ? params.minPrice / 100 : ""}
            className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-sm text-zinc-400" htmlFor="maxPrice">
            Max ($)
          </label>
          <input
            id="maxPrice"
            name="maxPrice"
            type="number"
            min={0}
            defaultValue={params.maxPrice !== undefined ? params.maxPrice / 100 : ""}
            className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
          />
        </div>
      </div>
      <div>
        <label className="text-sm text-zinc-400" htmlFor="sort">
          Sort
        </label>
        <select
          id="sort"
          name="sort"
          defaultValue={params.sort}
          className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>
      <div>
        <label className="text-sm text-zinc-400" htmlFor="free">
          Price type
        </label>
        <select
          id="free"
          name="free"
          defaultValue={params.free ?? ""}
          className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
        >
          <option value="">All</option>
          <option value="true">Free only</option>
          <option value="false">Paid only</option>
        </select>
      </div>
      {params.tag ? <input type="hidden" name="tag" value={params.tag} /> : null}
      <button
        type="submit"
        className="w-full rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white"
      >
        Apply filters
      </button>
    </form>
  );
}
