import { LegalPage } from "@/components/layout/legal-page";

export default function RefundPage() {
  return (
    <LegalPage title="Refund policy">
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Digital goods</h2>
        <p>
          Most purchases on tdsite are digital downloads delivered immediately. Because files can
          be copied once accessed, refunds are generally not available after a successful download.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">When we may refund</h2>
        <p>
          We may issue refunds when a listing was materially misdescribed, files are corrupted or
          unusable, duplicate charges occurred, or required by law. Contact support within 14 days of
          purchase with your order details.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">How to request</h2>
        <p>
          Email{" "}
          <a href="mailto:support@tdsite.example" className="text-zinc-100 underline">
            support@tdsite.example
          </a>{" "}
          with your order ID, the listing title, and a description of the issue. Approved refunds
          are returned to the original payment method.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Chargebacks</h2>
        <p>
          Please contact us before opening a payment dispute. Unresolved chargebacks may result in
          account restrictions.
        </p>
      </section>
    </LegalPage>
  );
}
