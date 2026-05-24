import { LegalPage } from "@/components/layout/legal-page";

export default function FaqPage() {
  return (
    <LegalPage title="Frequently asked questions">
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">What is tdsite?</h2>
        <p>
          tdsite is a marketplace for TouchDesigner artists to buy and sell .tox, .toe, and
          project bundles. Creators publish listings; buyers purchase and download files securely.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">How do I start selling?</h2>
        <p>
          Create an account, connect Stripe from your dashboard, upload a project file, and publish
          a listing. Paid listings require an active Stripe Connect payout account.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">What file types are supported?</h2>
        <p>
          We accept TouchDesigner project archives and component files. Uploaded files are scanned
          before they become available for download.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">How do downloads work?</h2>
        <p>
          After purchase, you receive a time-limited download link. Free listings follow the same
          secure delivery flow without payment.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Need help?</h2>
        <p>
          Contact support at{" "}
          <a href="mailto:support@tdsite.example" className="text-zinc-100 underline">
            support@tdsite.example
          </a>
          . We typically respond within two business days.
        </p>
      </section>
    </LegalPage>
  );
}
