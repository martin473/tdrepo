type Category = { id: string; name: string; slug: string };

type ListingFormProps = {
  categories: Category[];
  action: (formData: FormData) => void | Promise<void>;
  submitLabel: string;
  publishAction?: (formData: FormData) => void | Promise<void>;
  publishDisabled?: boolean;
  defaultValues?: {
    title?: string;
    description?: string;
    priceDollars?: number;
    categoryId?: string | null;
    tdVersion?: string | null;
    tags?: string;
  };
};

export function ListingForm({
  categories,
  action,
  submitLabel,
  publishAction,
  publishDisabled,
  defaultValues,
}: ListingFormProps) {
  return (
    <form action={action} className="max-w-xl space-y-4">
      <label className="block space-y-1 text-sm">
        <span>Title</span>
        <input
          name="title"
          required
          defaultValue={defaultValues?.title}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Description</span>
        <textarea
          name="description"
          rows={6}
          defaultValue={defaultValues?.description}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Price (USD)</span>
        <input
          name="priceDollars"
          type="number"
          min={0}
          step={0.01}
          defaultValue={defaultValues?.priceDollars ?? 0}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Category</span>
        <select
          name="categoryId"
          defaultValue={defaultValues?.categoryId ?? ""}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1 text-sm">
        <span>TouchDesigner version</span>
        <input
          name="tdVersion"
          placeholder="e.g. 2023.12000"
          defaultValue={defaultValues?.tdVersion ?? ""}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Tags (comma-separated, max 13) — required to publish</span>
        <input
          name="tags"
          placeholder="audio-reactive, glsl"
          defaultValue={defaultValues?.tags}
          className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2"
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-md bg-zinc-100 px-4 text-sm font-medium text-zinc-900 hover:bg-white"
        >
          {submitLabel}
        </button>
        {publishAction ? (
          <button
            type="submit"
            formAction={publishAction}
            disabled={publishDisabled}
            className="inline-flex h-10 items-center rounded-md border border-zinc-600 px-4 text-sm font-medium text-zinc-100 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Publish
          </button>
        ) : null}
      </div>
    </form>
  );
}
