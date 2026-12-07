import emailjs from "@emailjs/browser";

const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;

export interface NotificationEmailPayload {
  toEmail: string;
  toName?: string;
  subject: string;
  message: string;
}

export async function sendNotificationEmail(
  payload: NotificationEmailPayload
): Promise<boolean> {
  if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
    console.warn("EmailJS env variables missing; skipping email notification.");
    return false;
  }

  const trimmedEmail = payload.toEmail.trim();
  if (!trimmedEmail) {
    return false;
  }

  await emailjs.send(
    SERVICE_ID,
    TEMPLATE_ID,
    {
      to_email: trimmedEmail,
      name: payload.toName?.trim() || trimmedEmail,
      email: trimmedEmail,
      subject: payload.subject,
      message: payload.message,
    },
    { publicKey: PUBLIC_KEY }
  );

  return true;
}