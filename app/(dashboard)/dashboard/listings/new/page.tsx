import { getCategories } from "@/modules/listings/service";
import { createListingAction } from "@/app/(dashboard)/dashboard/listings/actions";
import { ListingForm } from "@/components/listings/listing-form";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function NewListingPage({ searchParams }: PageProps) {
  const { error } = await searchParams;
  const categories = await getCategories();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">New listing</h1>
      {error ? (
        <p className="rounded-lg border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      ) : null}
      <ListingForm categories={categories} action={createListingAction} submitLabel="Create draft" />
    </div>
  );
}
