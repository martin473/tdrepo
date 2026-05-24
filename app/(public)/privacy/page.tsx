import { LegalPage } from "@/components/layout/legal-page";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p className="text-zinc-400">Last updated: May 24, 2026</p>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Information we collect</h2>
        <p>
          We collect account information (email, username, profile details), transaction data
          processed by Stripe, and usage data such as pages visited and device information for
          security and product improvement.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">How we use information</h2>
        <p>
          We use your data to operate the marketplace, process orders, prevent fraud, communicate
          about your account, and improve the service. We do not sell personal information.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Sharing</h2>
        <p>
          We share data with service providers (payment processing, hosting, analytics) only as
          needed to deliver the service. We may disclose information when required by law.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Your choices</h2>
        <p>
          You may update profile information from your dashboard and request account deletion by
          contacting{" "}
          <a href="mailto:privacy@tdsite.example" className="text-zinc-100 underline">
            privacy@tdsite.example
          </a>
          .
        </p>
      </section>
    </LegalPage>
  );
}
