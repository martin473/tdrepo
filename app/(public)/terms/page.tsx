import { LegalPage } from "@/components/layout/legal-page";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service">
      <p className="text-zinc-400">Last updated: May 24, 2026</p>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Agreement</h2>
        <p>
          By using tdsite you agree to these terms. If you do not agree, do not use the service.
          We provide a platform connecting buyers and sellers of TouchDesigner digital goods.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Accounts</h2>
        <p>
          You are responsible for your account credentials and for activity under your account.
          You must provide accurate information and comply with applicable laws.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Seller responsibilities</h2>
        <p>
          Sellers warrant they own or have rights to distribute listed content, describe listings
          accurately, and honor the license terms they specify. We may remove listings that violate
          these terms or applicable law.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Limitation of liability</h2>
        <p>
          tdsite is provided &quot;as is.&quot; To the fullest extent permitted by law, we are not
          liable for indirect or consequential damages arising from use of the platform.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Contact</h2>
        <p>
          Questions about these terms:{" "}
          <a href="mailto:legal@tdsite.example" className="text-zinc-100 underline">
            legal@tdsite.example
          </a>
        </p>
      </section>
    </LegalPage>
  );
}
