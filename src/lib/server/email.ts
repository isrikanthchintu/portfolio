import "server-only";
import type { ContactInput } from "@/lib/contact/validation";
import { siteUrl } from "@/lib/site";
import { buildContactNotification } from "./emailTemplate";
import { getAnalyticsTimeZone, getEmailConfig } from "./env";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = 10_000;

export type NotificationOutcome = "sent" | "failed";

export interface OutgoingEmail {
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey: string;
}

export function isEmailConfigured(): boolean {
  return getEmailConfig() !== null;
}

export async function sendResendEmail(email: OutgoingEmail, logContext: string): Promise<NotificationOutcome> {
  const config = getEmailConfig();
  if (!config) {
    console.error(`[${logContext}] email not sent: RESEND_API_KEY, CONTACT_FROM_EMAIL or CONTACT_TO_EMAIL is missing`);
    return "failed";
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": email.idempotencyKey,
      },
      body: JSON.stringify({
        from: config.from,
        to: config.to,
        reply_to: email.replyTo,
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`[${logContext}] Resend responded ${response.status}: ${detail.slice(0, 500)}`);
      return "failed";
    }

    return "sent";
  } catch (error) {
    console.error(`[${logContext}] Resend request failed`, error);
    return "failed";
  }
}

export async function sendContactNotification(
  requestId: string,
  input: ContactInput,
  receivedAt: Date,
): Promise<NotificationOutcome> {
  const content = buildContactNotification(input, {
    requestId,
    receivedAt,
    timeZone: getAnalyticsTimeZone(),
    dashboardUrl: `${siteUrl}/admin/enquiries`,
  });

  return sendResendEmail({ ...content, replyTo: input.email, idempotencyKey: `contact-${requestId}` }, "contact");
}
