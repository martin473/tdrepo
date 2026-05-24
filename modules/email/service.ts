import { Resend } from "resend";

let client: Resend | null = null;

export function getResendApiKey(): string | undefined {
  return process.env.RESEND_API_KEY;
}

export function isResendConfigured(): boolean {
  return Boolean(getResendApiKey());
}

function getResendClient(): Resend {
  const apiKey = getResendApiKey();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  if (!client) {
    client = new Resend(apiKey);
  }

  return client;
}

function getFromAddress(): string {
  return process.env.RESEND_FROM_EMAIL ?? "tdsite <onboarding@resend.dev>";
}

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  if (!isResendConfigured()) {
    if (process.env.NODE_ENV === "development") {
      console.log("[email dev fallback]", {
        to: input.to,
        subject: input.subject,
        html: input.html,
      });
      return;
    }

    throw new Error("RESEND_API_KEY is not configured");
  }

  const resend = getResendClient();
  const result = await resend.emails.send({
    from: getFromAddress(),
    to: input.to,
    subject: input.subject,
    html: input.html,
  });

  if (result.error) {
    throw new Error(result.error.message);
  }
}
