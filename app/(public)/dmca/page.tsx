import { LegalPage } from "@/components/layout/legal-page";

export default function DmcaPage() {
  return (
    <LegalPage title="DMCA policy">
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Copyright complaints</h2>
        <p>
          tdsite respects intellectual property rights. If you believe content on our platform
          infringes your copyright, send a DMCA notice to our designated agent with the information
          below.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Required information</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>Identification of the copyrighted work claimed to be infringed</li>
          <li>URL or listing ID of the allegedly infringing material</li>
          <li>Your contact information and a statement of good-faith belief</li>
          <li>A statement, under penalty of perjury, that the information is accurate</li>
          <li>Your physical or electronic signature</li>
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Designated agent</h2>
        <p>
          Email:{" "}
          <a href="mailto:dmca@tdsite.example" className="text-zinc-100 underline">
            dmca@tdsite.example
          </a>
        </p>
        <p>
          We may remove or disable access to reported content and notify the uploader. Repeat
          infringers may have accounts terminated.
        </p>
      </section>
      <section>
        <h2 className="text-xl font-semibold text-zinc-100">Counter-notice</h2>
        <p>
          If you believe your content was removed in error, you may submit a counter-notice with
          the details required under 17 U.S.C. § 512(g). We will forward it to the original
          complainant when appropriate.
        </p>
      </section>
    </LegalPage>
  );
}
