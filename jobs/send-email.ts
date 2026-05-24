import { eq } from "drizzle-orm";

import { users } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { getDb } from "@/lib/db";
import { inngest, type EmailSendRequestedEvent } from "@/lib/inngest";
import {
  buildPasswordResetEmail,
  buildPurchaseEmail,
  buildWelcomeEmail,
} from "@/modules/email/templates";
import { sendEmail } from "@/modules/email/service";
import { findOrderById } from "@/modules/payments/order.repository";

export const sendEmailJob = inngest.createFunction(
  { id: "send-email", triggers: [{ event: "email/send.requested" }] },
  async ({ event }) => {
    const db = getDb();
    const appUrl = getEnv().NEXT_PUBLIC_APP_URL;
    const data = event.data as EmailSendRequestedEvent["data"];

    switch (data.type) {
      case "purchase_confirmation": {
        const user = await db.query.users.findFirst({
          where: eq(users.id, data.buyerId),
        });
        if (!user) return;

        const order = await findOrderById(db, data.orderId);
        if (!order) return;

        await sendEmail({
          to: user.email,
          subject: "Your tdsite purchase",
          html: buildPurchaseEmail({
            name: user.name ?? user.username,
            orderId: order.id,
            appUrl,
          }),
        });
        return;
      }
      case "welcome": {
        const user = await db.query.users.findFirst({
          where: eq(users.id, data.userId),
        });
        if (!user) return;

        await sendEmail({
          to: user.email,
          subject: "Welcome to tdsite",
          html: buildWelcomeEmail({
            name: user.name ?? user.username,
            appUrl,
          }),
        });
        return;
      }
      case "password_reset": {
        const user = await db.query.users.findFirst({
          where: eq(users.id, data.userId),
        });
        if (!user) return;

        await sendEmail({
          to: user.email,
          subject: "Reset your tdsite password",
          html: buildPasswordResetEmail({
            name: user.name ?? user.username,
            resetUrl: data.resetUrl,
          }),
        });
        return;
      }
      default: {
        const _exhaustive: never = data;
        return _exhaustive;
      }
    }
  },
);
