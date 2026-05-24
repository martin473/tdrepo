import { LegalPage } from "@/components/layout/legal-page";

export default function PricingPage() {
  return (
    <LegalPage title="Pricing">
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">For buyers</h2>
        <p>
          Browsing and creating an account is free. You pay only the listed price for each item.
          Taxes may apply depending on your location and are shown at checkout when applicable.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">For sellers</h2>
        <p>
          Listing on tdsite is free. When you sell a paid item, a platform fee is deducted from
          the transaction before payout. Free listings incur no platform fee.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Payouts</h2>
        <p>
          Sellers receive payouts through Stripe Connect. Payout timing and fees follow Stripe&apos;s
          standard schedule for your country and account status.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Changes</h2>
        <p>
          We may update fees with reasonable notice. Current rates apply to transactions completed
          after any published change date.
        </p>
      </section>
    </LegalPage>
  );
}
