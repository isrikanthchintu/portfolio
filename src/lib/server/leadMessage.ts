import { projects } from "@/data/portfolio";
import { LEAD_INTENT_LABELS, type LeadContact, type LeadIntent, type LeadSource } from "@/lib/leads/validation";
import type { Attribution, TrackMetadata } from "@/lib/tracking/events";
import { escapeHtml } from "./emailTemplate";
import { formatLocation, type VisitorContext } from "./requestContext";

export interface LeadMessageInput {
  id: string;
  contact: LeadContact;
  note: string | null;
  intent: LeadIntent;
  source: LeadSource;
  pagePath: string | null;
  viewedProjects: string[];
  attribution: Attribution;
  context: VisitorContext;
  timeline: { name: string; metadata: TrackMetadata }[];
  receivedAt: Date;
}

export interface LeadField {
  label: string;
  value: string;
}

const SOURCE_LABELS: Record<LeadSource, string> = {
  projects_prompt: "Projects prompt",
  contact_quick_action: "Contact quick action",
};

const QUIET_EVENTS = new Set(["session_start", "scroll_depth", "project_view", "lead_submit"]);
const projectNames = new Map(projects.map((project) => [project.slug, project.name]));

function describeAttribution(attribution: Attribution): string {
  const parts = [
    attribution.ref ? `ref=${attribution.ref}` : null,
    attribution.utmSource ? `utm_source=${attribution.utmSource}` : null,
    attribution.utmMedium ? `utm_medium=${attribution.utmMedium}` : null,
    attribution.utmCampaign ? `utm_campaign=${attribution.utmCampaign}` : null,
    attribution.landingReferrer ? `referrer=${attribution.landingReferrer}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Direct / unknown";
}

export function summarizeTimeline(timeline: LeadMessageInput["timeline"]) {
  const counts = new Map<string, number>();
  const projectsTouched = new Set<string>();
  let maxScroll = 0;

  for (const entry of timeline) {
    const projectName = entry.metadata.projectName;
    if (typeof projectName === "string") projectsTouched.add(projectName);
    if (entry.name === "scroll_depth" && typeof entry.metadata.depth === "number") {
      maxScroll = Math.max(maxScroll, entry.metadata.depth);
    }
    if (!QUIET_EVENTS.has(entry.name)) counts.set(entry.name, (counts.get(entry.name) ?? 0) + 1);
  }

  const interactions = [...counts].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name));
  return { interactions, projectsTouched: [...projectsTouched], maxScroll };
}

export function buildLeadFields(lead: LeadMessageInput): LeadField[] {
  const { interactions, projectsTouched, maxScroll } = summarizeTimeline(lead.timeline);
  const viewed = lead.viewedProjects.map((slug) => projectNames.get(slug) ?? slug);
  const device = [lead.context.deviceType, lead.context.os, lead.context.browser].filter(Boolean).join(" · ");

  return [
    { label: "Contact", value: `${lead.contact.value} (${lead.contact.type === "email" ? "email" : "LinkedIn"})` },
    { label: "Request", value: LEAD_INTENT_LABELS[lead.intent] },
    { label: "Note", value: lead.note ?? "—" },
    { label: "Location", value: formatLocation(lead.context) ?? "Unknown" },
    { label: "Network", value: lead.context.asn ?? "Unknown" },
    { label: "Device", value: device || "Unknown" },
    { label: "Attribution", value: describeAttribution(lead.attribution) },
    { label: "Viewed projects", value: viewed.length ? viewed.join(", ") : "None recorded" },
    { label: "Interacted with", value: projectsTouched.length ? projectsTouched.join(", ") : "—" },
    { label: "Activity", value: [...interactions, maxScroll ? `scrolled ${maxScroll}%` : null].filter(Boolean).join(", ") || "—" },
    { label: "Captured via", value: `${SOURCE_LABELS[lead.source]}${lead.pagePath ? ` on ${lead.pagePath}` : ""}` },
    { label: "Lead ID", value: lead.id },
  ];
}

export function leadTitle(lead: LeadMessageInput): string {
  return `New lead: ${LEAD_INTENT_LABELS[lead.intent]}`;
}

const UNESCAPED_DISCORD_FIELDS = new Set(["Contact", "Lead ID"]);

function escapeDiscord(value: string): string {
  return value.replace(/([\\`*_~|>[\]])/g, "\\$1");
}

function escapeSlack(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function clip(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function buildDiscordPayload(lead: LeadMessageInput) {
  return {
    username: "Portfolio leads",
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: clip(leadTitle(lead), 256),
        color: 0x1e2d4f,
        timestamp: lead.receivedAt.toISOString(),
        fields: buildLeadFields(lead).map((field) => ({
          name: field.label,
          value: clip(UNESCAPED_DISCORD_FIELDS.has(field.label) ? field.value : escapeDiscord(field.value), 1024),
          inline: !["Note", "Attribution", "Activity", "Contact"].includes(field.label),
        })),
      },
    ],
  };
}

export function buildSlackPayload(lead: LeadMessageInput) {
  const lines = buildLeadFields(lead).map((field) => `*${field.label}:* ${escapeSlack(field.value)}`);
  return {
    text: escapeSlack(`${leadTitle(lead)} from ${lead.contact.value}`),
    blocks: [
      { type: "header", text: { type: "plain_text", text: clip(leadTitle(lead), 150) } },
      { type: "section", text: { type: "mrkdwn", text: clip(lines.join("\n"), 2900) } },
    ],
  };
}

export function buildGenericPayload(lead: LeadMessageInput) {
  return {
    type: "lead",
    id: lead.id,
    receivedAt: lead.receivedAt.toISOString(),
    title: leadTitle(lead),
    contact: lead.contact,
    note: lead.note,
    intent: lead.intent,
    source: lead.source,
    pagePath: lead.pagePath,
    viewedProjects: lead.viewedProjects,
    attribution: lead.attribution,
    visitor: lead.context,
    activity: summarizeTimeline(lead.timeline),
    fields: buildLeadFields(lead),
  };
}

export function buildLeadEmail(lead: LeadMessageInput) {
  const fields = buildLeadFields(lead);
  const rows = fields
    .map(
      (field) =>
        `<tr><td style="padding:8px 0;color:#565d68;font-size:13px;width:140px;vertical-align:top;">${escapeHtml(field.label)}</td><td style="padding:8px 0;color:#0b0d10;font-size:15px;vertical-align:top;word-break:break-word;">${escapeHtml(field.value).replace(/\n/g, "<br>")}</td></tr>`,
    )
    .join("");

  return {
    subject: clip(`${leadTitle(lead)} — ${lead.contact.value}`, 180),
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#f5f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid rgba(0,0,0,0.11);border-radius:16px;"><tr><td style="padding:28px 32px;"><p style="margin:0 0 8px;color:#1e2d4f;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;font-weight:600;">Portfolio lead</p><h1 style="margin:0 0 16px;color:#0b0d10;font-size:22px;line-height:1.3;">${escapeHtml(leadTitle(lead))}</h1><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(0,0,0,0.11);">${rows}</table></td></tr></table></body></html>`,
    text: [leadTitle(lead), "", ...fields.map((field) => `${field.label}: ${field.value}`)].join("\n"),
  };
}
