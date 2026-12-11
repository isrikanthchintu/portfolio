import { isValidEmail, sanitizeMultiline, sanitizeSingleLine } from "@/lib/contact/validation";
import { stripLoneSurrogates } from "@/lib/tracking/events";

export const LEAD_INTENTS = ["project_followup", "architecture_notes", "intro_call", "quick_connect"] as const;
export type LeadIntent = (typeof LEAD_INTENTS)[number];

export const LEAD_SOURCES = ["projects_prompt", "contact_quick_action"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_INTENT_LABELS: Record<LeadIntent, string> = {
  project_followup: "Architecture notes or walkthrough",
  architecture_notes: "Request architecture notes",
  intro_call: "Book a 15-min intro chat",
  quick_connect: "Quick connect",
};

export const LEAD_LIMITS = {
  contact: { max: 254 },
  note: { max: 500 },
  maxLinksInNote: 2,
} as const;

export type LeadContactType = "email" | "linkedin";

export interface LeadContact {
  type: LeadContactType;
  value: string;
}

export type LeadField = "contact" | "note";
export type LeadFieldErrors = Partial<Record<LeadField, string>>;

export interface LeadInput {
  contact: LeadContact;
  note: string | null;
  intent: LeadIntent;
  source: LeadSource;
}

export type LeadValidationResult = { ok: true; data: LeadInput } | { ok: false; errors: LeadFieldErrors };

const LINKEDIN_HOST = /^(?:[a-z]{2,3}\.)?linkedin\.com$/;
const LINKEDIN_HANDLE = /^[A-Za-z0-9\-_%.]{3,100}$/;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/gi;

export function parseLinkedInProfile(raw: string): string | null {
  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (!LINKEDIN_HOST.test(host)) return null;

  const [section, handle] = url.pathname.split("/").filter(Boolean);
  if (section?.toLowerCase() !== "in" || !handle || !LINKEDIN_HANDLE.test(handle)) return null;

  return `https://www.linkedin.com/in/${handle}`;
}

export function parseLeadContact(raw: unknown): LeadContact | null {
  const value = sanitizeSingleLine(raw);
  if (!value || value.length > LEAD_LIMITS.contact.max) return null;

  if (value.includes("@") && !value.includes("/")) {
    const email = value.toLowerCase();
    return isValidEmail(email) ? { type: "email", value: email } : null;
  }

  const profile = parseLinkedInProfile(value);
  return profile ? { type: "linkedin", value: profile } : null;
}

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (options as readonly string[]).includes(value);
}

export function validateLead(raw: unknown): LeadValidationResult {
  const body = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const errors: LeadFieldErrors = {};

  const contactText = sanitizeSingleLine(body.contact);
  const contact = parseLeadContact(contactText);
  if (!contactText) errors.contact = "Enter your email or LinkedIn profile URL.";
  else if (!contact) errors.contact = "Enter a valid email or a linkedin.com/in/… profile URL.";

  const note = stripLoneSurrogates(sanitizeMultiline(body.note));
  if (note.length > LEAD_LIMITS.note.max) {
    errors.note = `Keep the note under ${LEAD_LIMITS.note.max} characters.`;
  } else if ((note.match(URL_PATTERN)?.length ?? 0) > LEAD_LIMITS.maxLinksInNote) {
    errors.note = `Please include no more than ${LEAD_LIMITS.maxLinksInNote} links.`;
  }

  const intent = isOneOf(LEAD_INTENTS, body.intent) ? body.intent : null;
  const source = isOneOf(LEAD_SOURCES, body.source) ? body.source : null;
  if (!intent || !source) errors.contact ??= "This request could not be sent. Please refresh the page and try again.";

  if (Object.keys(errors).length > 0 || !contact || !intent || !source) return { ok: false, errors };

  return { ok: true, data: { contact, note: note || null, intent, source } };
}
