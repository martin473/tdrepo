import { redirect } from "next/navigation";

import { requireUser } from "@/lib/session";
import { ConnectError, createConnectOnboardingUrl } from "@/modules/payments/connect.service";

export async function GET() {
  const session = await requireUser();

  try {
    const url = await createConnectOnboardingUrl(session.user.id, session.user.email);
    redirect(url);
  } catch (error) {
    if (error instanceof ConnectError) {
      redirect(`/dashboard/selling?error=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
}
