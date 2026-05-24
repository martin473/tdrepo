import Link from "next/link";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/session";
import { getSellerConnectSummary } from "@/modules/payments/connect.service";

type PageProps = {
  searchParams: Promise<{ onboarded?: string; error?: string }>;
};

function statusLabel(status: string): string {
  switch (status) {
    case "active":
      return "Connected";
    case "pending":
      return "Pending verification";
    case "restricted":
      return "Restricted — action required";
    default:
      return "Not started";
  }
}

export default async function SellingPage({ searchParams }: PageProps) {
  const session = await requireUser();
  const { onboarded, error } = await searchParams;
  const summary = await getSellerConnectSummary(session.user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Start selling</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Connect Stripe to publish paid listings. Free listings do not require payout setup.
        </p>
      </div>

      {onboarded ? (
        <p className="text-sm text-green-400">
          Stripe onboarding submitted. Payout status updates after Stripe verifies your account.
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      <section className="rounded-lg border border-zinc-800 p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold">Stripe Connect</h2>
            <p className="mt-1 text-sm text-zinc-400">Status: {statusLabel(summary.payoutStatus)}</p>
          </div>
          {summary.payoutStatus === "active" ? (
            <span className="rounded-full border border-green-800 px-3 py-1 text-xs text-green-400">
              Ready for paid listings
            </span>
          ) : summary.stripeConfigured ? (
            <Link href="/dashboard/selling/onboard">
              <Button>Connect Stripe</Button>
            </Link>
          ) : (
            <Button disabled>Stripe not configured</Button>
          )}
        </div>
      </section>

      <Link href="/dashboard/listings" className="text-sm text-zinc-400 underline">
        Back to listings
      </Link>
    </div>
  );
}
