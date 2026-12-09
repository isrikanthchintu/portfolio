export const CONTACT_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  phone: { max: 32, minDigits: 7, maxDigits: 15 },
  subject: { max: 150 },
  message: { min: 10, max: 5000 },
  maxLinksInMessage: 3,
} as const;

export const CONTACT_FIELDS = ["name", "email", "phone", "subject", "message"] as const;

export type ContactField = (typeof CONTACT_FIELDS)[number];

export interface ContactInput {
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string | null;
}

export type ContactFieldErrors = Partial<Record<ContactField, string>>;

export type ContactValidationResult =
  | { ok: true; data: ContactInput }
  | { ok: false; errors: ContactFieldErrors };

const INVISIBLE_AND_CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;
const LINE_BREAKS = /[\r\n\t\u2028\u2029]+/g;
const EMAIL_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]+$/;
const URL_PATTERN = /\b(?:https?:\/\/|www\.)\S+/gi;
const LETTER_PATTERN = /\p{L}/u;

function asText(value: unknown): string {
  return typeof value === "string" ? value.normalize("NFC") : "";
}

export function sanitizeSingleLine(value: unknown): string {
  return asText(value)
    .replace(INVISIBLE_AND_CONTROL, "")
    .replace(LINE_BREAKS, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeMultiline(value: unknown): string {
  return asText(value)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2028\u2029]/g, "\n")
    .replace(INVISIBLE_AND_CONTROL, "")
    .replace(/\t/g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \u00A0]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function isValidEmail(email: string): boolean {
  if (email.length > CONTACT_LIMITS.email.max) return false;
  if (!EMAIL_PATTERN.test(email)) return false;
  const [local] = email.split("@");
  if (local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;
  return true;
}

export function isValidPhone(phone: string): boolean {
  if (phone.length > CONTACT_LIMITS.phone.max) return false;
  if (!PHONE_PATTERN.test(phone)) return false;
  if (phone.indexOf("+") > 0) return false;
  const digits = phone.replace(/\D/g, "").length;
  return digits >= CONTACT_LIMITS.phone.minDigits && digits <= CONTACT_LIMITS.phone.maxDigits;
}

function countLinks(text: string): number {
  return text.match(URL_PATTERN)?.length ?? 0;
}

function field(raw: unknown, key: ContactField): unknown {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>)[key] : undefined;
}

export function validateContact(raw: unknown): ContactValidationResult {
  const name = sanitizeSingleLine(field(raw, "name"));
  const email = sanitizeSingleLine(field(raw, "email"));
  const phone = sanitizeSingleLine(field(raw, "phone"));
  const subject = sanitizeSingleLine(field(raw, "subject"));
  const message = sanitizeMultiline(field(raw, "message"));
  const errors: ContactFieldErrors = {};

  if (!name) errors.name = "Please enter your name.";
  else if (name.length < CONTACT_LIMITS.name.min) errors.name = "Please enter your full name.";
  else if (name.length > CONTACT_LIMITS.name.max) errors.name = `Name must be ${CONTACT_LIMITS.name.max} characters or fewer.`;
  else if (!LETTER_PATTERN.test(name) || countLinks(name) > 0) errors.name = "Please enter a valid name.";

  if (!email) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "Please enter a valid email address, like name@example.com.";

  if (phone && !isValidPhone(phone)) {
    errors.phone = "Please enter a valid phone number with 7 to 15 digits, for example +91 98765 43210.";
  }

  if (subject.length > CONTACT_LIMITS.subject.max) {
    errors.subject = `Subject must be ${CONTACT_LIMITS.subject.max} characters or fewer.`;
  } else if (countLinks(subject) > 0) {
    errors.subject = "Please leave links out of the subject.";
  }

  if (message) {
    if (message.length < CONTACT_LIMITS.message.min) {
      errors.message = `Message must be at least ${CONTACT_LIMITS.message.min} characters, or leave it empty.`;
    } else if (message.length > CONTACT_LIMITS.message.max) {
      errors.message = `Message must be ${CONTACT_LIMITS.message.max} characters or fewer.`;
    } else if (countLinks(message) > CONTACT_LIMITS.maxLinksInMessage) {
      errors.message = `Please include no more than ${CONTACT_LIMITS.maxLinksInMessage} links.`;
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: { name, email, phone: phone || null, subject: subject || null, message: message || null },
  };
}
