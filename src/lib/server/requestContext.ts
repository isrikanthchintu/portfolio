import { sanitizeSingleLine } from "@/lib/contact/validation";
import { type DeviceType, detectDeviceType } from "./analyticsRequest";

export interface VisitorContext {
  country: string | null;
  region: string | null;
  city: string | null;
  asn: string | null;
  deviceType: DeviceType;
  os: string | null;
  browser: string | null;
}

const ASN_HEADERS = ["x-vercel-ip-as-number", "x-vercel-ip-asn"];

const OS_RULES: [RegExp, string][] = [
  [/windows phone/i, "Windows Phone"],
  [/windows nt/i, "Windows"],
  [/ipad/i, "iPadOS"],
  [/iphone|ipod/i, "iOS"],
  [/cros/i, "ChromeOS"],
  [/android/i, "Android"],
  [/mac os x|macintosh/i, "macOS"],
  [/linux/i, "Linux"],
];

const BROWSER_RULES: [RegExp, string][] = [
  [/edg(?:e|a|ios)?\/(\d{1,4})/i, "Edge"],
  [/opr\/(\d{1,4})|opera.+version\/(\d{1,4})/i, "Opera"],
  [/samsungbrowser\/(\d{1,4})/i, "Samsung Internet"],
  [/(?:firefox|fxios)\/(\d{1,4})/i, "Firefox"],
  [/(?:chrome|crios)\/(\d{1,4})/i, "Chrome"],
  [/version\/(\d{1,4}).+safari/i, "Safari"],
];

function decodeHeader(value: string | null): string | null {
  if (!value) return null;
  try {
    return sanitizeSingleLine(decodeURIComponent(value)) || null;
  } catch {
    return sanitizeSingleLine(value) || null;
  }
}

export function readGeoHeaders(headers: Headers) {
  const country = headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  const region = headers.get("x-vercel-ip-country-region")?.trim().toUpperCase() ?? "";
  const city = decodeHeader(headers.get("x-vercel-ip-city"));
  const asnRaw = ASN_HEADERS.map((name) => headers.get(name)?.trim()).find(Boolean) ?? "";
  const asn = asnRaw.replace(/^AS/i, "");

  return {
    country: /^[A-Z]{2}$/.test(country) ? country : null,
    region: /^[A-Z0-9]{1,10}$/.test(region) ? region : null,
    city: city && city.length <= 100 ? city : null,
    asn: /^\d{1,10}$/.test(asn) ? `AS${asn}` : null,
  };
}

export function parseUserAgent(userAgent: string | null | undefined) {
  const ua = userAgent ?? "";
  const os = OS_RULES.find(([pattern]) => pattern.test(ua))?.[1] ?? null;

  let browser: string | null = null;
  for (const [pattern, name] of BROWSER_RULES) {
    const match = ua.match(pattern);
    if (match) {
      const version = match.slice(1).find(Boolean);
      browser = version ? `${name} ${version}` : name;
      break;
    }
  }

  return { deviceType: detectDeviceType(ua), os, browser };
}

export function readVisitorContext(request: Request): VisitorContext {
  return { ...readGeoHeaders(request.headers), ...parseUserAgent(request.headers.get("user-agent")) };
}

export function formatLocation(context: Pick<VisitorContext, "city" | "region" | "country">): string | null {
  const parts = [context.city, context.region, context.country].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}
