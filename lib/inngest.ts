import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "tdsite" });

export type UploadCompletedEvent = {
  name: "upload/completed";
  data: { fileId: string };
};

export type EmailSendRequestedEvent = {
  name: "email/send.requested";
  data:
    | { type: "purchase_confirmation"; buyerId: string; orderId: string }
    | { type: "welcome"; userId: string }
    | { type: "password_reset"; userId: string; resetUrl: string };
};

export type TdsiteEvents = UploadCompletedEvent | EmailSendRequestedEvent;
