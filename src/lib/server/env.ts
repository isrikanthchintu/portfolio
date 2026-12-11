import "server-only";

export class ConfigError extends Error {}

const DEFAULT_TIME_ZONE = "Asia/Kolkata";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new ConfigError(`Missing required environment variable ${name}`);
  return value;
}

function optional(name: string): string | null {
  return process.env[name]?.trim() || null;
}

const IANA_TIME_ZONE = /^(?:UTC|[A-Za-z]+(?:\/[A-Za-z0-9_+-]+)+)$/;

export function isValidTimeZone(timeZone: string): boolean {
  if (!IANA_TIME_ZONE.test(timeZone)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function getSupabaseConfig() {
  return {
    url: required("SUPABASE_URL"),
    anonKey: required("SUPABASE_ANON_KEY"),
  };
}

export function getServiceRoleKey(): string {
  return required("SUPABASE_SERVICE_ROLE_KEY");
}

export function getRateLimitSecret(): string {
  const secret = required("RATE_LIMIT_SECRET");
  if (secret.length < 32) throw new ConfigError("RATE_LIMIT_SECRET must be at least 32 characters");
  return secret;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(optional("SUPABASE_URL") && optional("SUPABASE_SERVICE_ROLE_KEY"));
}

export function hasRateLimitSecret(): boolean {
  return (optional("RATE_LIMIT_SECRET")?.length ?? 0) >= 32;
}

function webhookUrl(name: string): string | null {
  const value = optional(name);
  if (!value) return null;
  try {
    const url = new URL(value);
    const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol === "https:" || (url.protocol === "http:" && isLocal)) return url.toString();
  } catch {
    return null;
  }
  console.error(`[env] ignoring ${name}: it must be an https URL`);
  return null;
}

export function getLeadWebhookConfig() {
  return {
    discord: webhookUrl("DISCORD_WEBHOOK_URL"),
    slack: webhookUrl("SLACK_WEBHOOK_URL"),
    generic: webhookUrl("LEAD_WEBHOOK_URL"),
  };
}

export function getEventsWebhookUrl(): string | null {
  return webhookUrl("EVENTS_WEBHOOK_URL");
}

export function getAnalyticsTimeZone(): string {
  const configured = optional("ANALYTICS_TIME_ZONE");
  return configured && isValidTimeZone(configured) ? configured : DEFAULT_TIME_ZONE;
}

export function getEmailConfig() {
  const apiKey = optional("RESEND_API_KEY");
  const from = optional("CONTACT_FROM_EMAIL");
  const to = optional("CONTACT_TO_EMAIL")
    ?.split(",")
    .map((address) => address.trim())
    .filter(Boolean);

  if (!apiKey || !from || !to?.length) return null;
  return { apiKey, from, to };
}
