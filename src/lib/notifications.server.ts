import { notifyOwner } from "@lovable.dev/email-js";

export async function sendOwnerNotification(
  subject: string,
  text: string,
  idempotencyKey: string,
) {
  return notifyOwner(
    { subject, text },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey },
  );
}
