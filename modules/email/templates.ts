function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildPurchaseEmail(input: {
  name: string;
  orderId: string;
  appUrl: string;
}): string {
  const name = escapeHtml(input.name);
  const orderUrl = `${input.appUrl}/dashboard/purchases`;

  return `<!DOCTYPE html>
<html>
  <body style="font-family: sans-serif; color: #18181b; line-height: 1.5;">
    <h1>Thanks for your purchase</h1>
    <p>Hi ${name},</p>
    <p>Your order <strong>${escapeHtml(input.orderId)}</strong> is ready.</p>
    <p><a href="${orderUrl}">View your downloads</a> in your dashboard.</p>
    <p>— tdsite</p>
  </body>
</html>`;
}

export function buildWelcomeEmail(input: { name: string; appUrl: string }): string {
  const name = escapeHtml(input.name);

  return `<!DOCTYPE html>
<html>
  <body style="font-family: sans-serif; color: #18181b; line-height: 1.5;">
    <h1>Welcome to tdsite</h1>
    <p>Hi ${name},</p>
    <p>Your account is ready. Browse TouchDesigner listings and start building.</p>
    <p><a href="${input.appUrl}/browse">Browse listings</a></p>
    <p>— tdsite</p>
  </body>
</html>`;
}

export function buildPasswordResetEmail(input: {
  name: string;
  resetUrl: string;
}): string {
  const name = escapeHtml(input.name);

  return `<!DOCTYPE html>
<html>
  <body style="font-family: sans-serif; color: #18181b; line-height: 1.5;">
    <h1>Reset your password</h1>
    <p>Hi ${name},</p>
    <p>We received a request to reset your tdsite password.</p>
    <p><a href="${input.resetUrl}">Reset password</a></p>
    <p>If you did not request this, you can ignore this email.</p>
    <p>— tdsite</p>
  </body>
</html>`;
}
