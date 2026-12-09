import "server-only";
import type { ContactInput } from "@/lib/contact/validation";
import { siteUrl } from "@/lib/site";
import { buildContactNotification } from "./emailTemplate";
import { getAnalyticsTimeZone, getEmailConfig } from "./env";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const RESEND_TIMEOUT_MS = 10_000;

export type NotificationOutcome = "sent" | "failed";

export async function sendContactNotification(
  requestId: string,
  input: ContactInput,
  receivedAt: Date,
): Promise<NotificationOutcome> {
  const config = getEmailConfig();
  if (!config) {
    console.error("[contact] email not sent: RESEND_API_KEY, CONTACT_FROM_EMAIL or CONTACT_TO_EMAIL is missing");
    return "failed";
  }

  const content = buildContactNotification(input, {
    requestId,
    receivedAt,
    timeZone: getAnalyticsTimeZone(),
    dashboardUrl: `${siteUrl}/admin/enquiries`,
  });

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `contact-${requestId}`,
      },
      body: JSON.stringify({
        from: config.from,
        to: config.to,
        reply_to: input.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`[contact] Resend responded ${response.status}: ${detail.slice(0, 500)}`);
      return "failed";
    }

    return "sent";
  } catch (error) {
    console.error("[contact] Resend request failed", error);
    return "failed";
  }
}
