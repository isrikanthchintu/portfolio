import "server-only";
import { isEmailConfigured, sendResendEmail } from "./email";
import { getLeadWebhookConfig } from "./env";
import {
  buildDiscordPayload,
  buildGenericPayload,
  buildLeadEmail,
  buildSlackPayload,
  type LeadMessageInput,
} from "./leadMessage";
import type { LeadNotificationStatus } from "./trackingStore";

const WEBHOOK_TIMEOUT_MS = 8_000;

async function postWebhook(channel: string, url: string, payload: unknown): Promise<boolean> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    if (response.ok) return true;
    const detail = await response.text().catch(() => "");
    console.error(`[inquiry] ${channel} webhook responded ${response.status}: ${detail.slice(0, 300)}`);
    return false;
  } catch (error) {
    console.error(`[inquiry] ${channel} webhook failed`, error);
    return false;
  }
}

export async function notifyLead(lead: LeadMessageInput): Promise<LeadNotificationStatus> {
  const webhooks = getLeadWebhookConfig();
  const deliveries: Promise<boolean>[] = [];

  if (webhooks.discord) deliveries.push(postWebhook("discord", webhooks.discord, buildDiscordPayload(lead)));
  if (webhooks.slack) deliveries.push(postWebhook("slack", webhooks.slack, buildSlackPayload(lead)));
  if (webhooks.generic) deliveries.push(postWebhook("generic", webhooks.generic, buildGenericPayload(lead)));
  if (isEmailConfigured()) {
    const email = buildLeadEmail(lead);
    deliveries.push(
      sendResendEmail(
        {
          ...email,
          replyTo: lead.contact.type === "email" ? lead.contact.value : undefined,
          idempotencyKey: `lead-${lead.id}`,
        },
        "inquiry",
      ).then((outcome) => outcome === "sent"),
    );
  }

  if (deliveries.length === 0) {
    console.warn("[inquiry] no lead notification channel is configured");
    return "skipped";
  }

  const results = await Promise.all(deliveries);
  return results.some(Boolean) ? "sent" : "failed";
}
