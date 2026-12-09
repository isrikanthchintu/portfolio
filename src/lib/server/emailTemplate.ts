import type { ContactInput } from "@/lib/contact/validation";

export interface ContactNotificationContent {
  subject: string;
  html: string;
  text: string;
}

interface NotificationContext {
  requestId: string;
  receivedAt: Date;
  timeZone: string;
  dashboardUrl: string | null;
}

const MAX_SUBJECT_LENGTH = 180;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatReceivedAt(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone, timeZoneName: "short" }).format(date);
  } catch {
    return date.toISOString();
  }
}

function detailRow(label: string, value: string, href?: string): string {
  const content = href
    ? `<a href="${escapeHtml(href)}" style="color:#1e2d4f;text-decoration:underline;">${escapeHtml(value)}</a>`
    : escapeHtml(value);
  return `<tr><td style="padding:8px 0;color:#565d68;font-size:13px;width:110px;vertical-align:top;">${escapeHtml(label)}</td><td style="padding:8px 0;color:#0b0d10;font-size:15px;vertical-align:top;">${content}</td></tr>`;
}

export function buildContactNotification(input: ContactInput, context: NotificationContext): ContactNotificationContent {
  const headline = input.subject ? `${input.subject} — ${input.name}` : `New enquiry from ${input.name}`;
  const subject = `Portfolio enquiry: ${headline}`.slice(0, MAX_SUBJECT_LENGTH);
  const receivedAt = formatReceivedAt(context.receivedAt, context.timeZone);

  const rows = [
    detailRow("Name", input.name),
    detailRow("Email", input.email, `mailto:${input.email}`),
    input.phone ? detailRow("Phone", input.phone, `tel:${input.phone.replace(/[^\d+]/g, "")}`) : "",
    input.subject ? detailRow("Subject", input.subject) : "",
    detailRow("Received", receivedAt),
  ].join("");

  const messageHtml = input.message
    ? escapeHtml(input.message).replace(/\n/g, "<br>")
    : `<span style="color:#565d68;font-style:italic;">No message was included.</span>`;
  const dashboardLink = context.dashboardUrl
    ? `<p style="margin:24px 0 0;"><a href="${escapeHtml(context.dashboardUrl)}" style="display:inline-block;background:#1e2d4f;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px;font-weight:600;">Open admin dashboard</a></p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6f8;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid rgba(0,0,0,0.11);border-radius:16px;">
<tr><td style="padding:28px 32px 8px;">
<p style="margin:0 0 8px;color:#1e2d4f;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:600;">New portfolio enquiry</p>
<h1 style="margin:0;color:#0b0d10;font-size:22px;line-height:1.3;">${escapeHtml(headline)}</h1>
</td></tr>
<tr><td style="padding:16px 32px 0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(0,0,0,0.11);border-bottom:1px solid rgba(0,0,0,0.11);">${rows}</table>
</td></tr>
<tr><td style="padding:24px 32px 32px;">
<p style="margin:0 0 8px;color:#565d68;font-size:13px;">Message</p>
<div style="color:#0b0d10;font-size:15px;line-height:1.6;white-space:normal;word-break:break-word;">${messageHtml}</div>
${dashboardLink}
<p style="margin:24px 0 0;color:#565d68;font-size:12px;">Reply to this email to respond to ${escapeHtml(input.name)} directly. Reference: ${escapeHtml(context.requestId)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [
    "New portfolio enquiry",
    "",
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    input.phone ? `Phone: ${input.phone}` : null,
    input.subject ? `Subject: ${input.subject}` : null,
    `Received: ${receivedAt}`,
    "",
    "Message:",
    input.message ?? "(No message was included.)",
    "",
    context.dashboardUrl ? `Admin dashboard: ${context.dashboardUrl}` : null,
    `Reference: ${context.requestId}`,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  return { subject, html, text };
}
