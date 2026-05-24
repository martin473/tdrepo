import { isPayPalConfigured } from "@/modules/payments/paypal.service";

export function PayPalNote() {
  if (!isPayPalConfigured()) {
    return null;
  }

  return (
    <p className="mt-2 text-sm text-zinc-500">PayPal checkout is available at checkout.</p>
  );
}
