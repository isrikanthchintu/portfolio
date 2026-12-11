export type DeviceType = "mobile" | "tablet" | "desktop";

export interface PageViewInput {
  visitorId: string;
  path: string;
  referrer: string | null;
}

export const PAGE_VIEW_DEDUPE_MINUTES = 30;

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BOT_PATTERN =
  /bot|crawl|spider|slurp|scrape|fetch|headless|lighthouse|pagespeed|preview|monitor|uptime|curl|wget|python-requests|axios|node-fetch|go-http-client|okhttp|java\/|httpclient|facebookexternalhit|embedly|vercel-screenshot|playwright|puppeteer|phantomjs/i;
const TABLET_PATTERN = /ipad|tablet|playbook|silk|kindle|nexus (?:7|9|10)|sm-t\d|tab(?:\s|-)?\d/i;
const MOBILE_PATTERN = /mobi|iphone|ipod|android.+mobile|windows phone|blackberry|bb10|opera mini|iemobile/i;
const EXCLUDED_PATH_PREFIXES = ["/admin", "/api", "/_next"];
const MAX_PATH_LENGTH = 512;
const MAX_REFERRER_LENGTH = 255;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || userAgent.trim().length < 10) return true;
  return BOT_PATTERN.test(userAgent);
}

export function detectDeviceType(userAgent: string | null | undefined): DeviceType {
  const ua = userAgent ?? "";
  if (TABLET_PATTERN.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua))) return "tablet";
  if (MOBILE_PATTERN.test(ua)) return "mobile";
  return "desktop";
}

export function isExcludedPath(path: string): boolean {
  return EXCLUDED_PATH_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function normalizePagePath(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return null;

  let pathname: string;
  try {
    pathname = new URL(raw, "https://placeholder.invalid").pathname;
  } catch {
    return null;
  }

  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname;
  if (trimmed.length > MAX_PATH_LENGTH || isExcludedPath(trimmed)) return null;
  return trimmed;
}

function stripWww(host: string): string {
  return host.toLowerCase().replace(/^www\./, "");
}

export function normalizeReferrer(raw: unknown, ownHost: string | null): string | null {
  if (typeof raw !== "string" || raw.trim() === "") return null;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = stripWww(url.hostname);
  if (!host || host.length > MAX_REFERRER_LENGTH) return null;
  if (ownHost && host === stripWww(ownHost.split(":")[0])) return null;
  return host;
}

export function parsePageView(raw: unknown, ownHost: string | null): PageViewInput | null {
  if (!raw || typeof raw !== "object") return null;
  const body = raw as Record<string, unknown>;

  if (typeof body.visitorId !== "string" || !UUID_PATTERN.test(body.visitorId)) return null;

  const path = normalizePagePath(body.path);
  if (!path) return null;

  return {
    visitorId: body.visitorId.toLowerCase(),
    path,
    referrer: normalizeReferrer(body.referrer, ownHost),
  };
}
