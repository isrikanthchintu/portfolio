const VISITOR_ID_KEY = "pf:visitor-id";
const RECENT_VIEWS_KEY = "pf:recent-views";
const OPT_OUT_KEY = "pf:analytics-opt-out";
const DEDUPE_WINDOW_MS = 30 * 60 * 1000;
const CLIENT_BOT_PATTERN = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|playwright|puppeteer|phantomjs/i;

type NavigatorWithPrivacy = Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
type WindowWithDnt = Window & { doNotTrack?: string };

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    return;
  }
}

function randomUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

let ephemeralVisitorId: string | null = null;

export function getVisitorId(): string {
  const stored = readStorage(VISITOR_ID_KEY);
  if (stored) return stored;
  const created = ephemeralVisitorId ?? randomUuid();
  ephemeralVisitorId = created;
  writeStorage(VISITOR_ID_KEY, created);
  return created;
}

function hasPrivacySignal(): boolean {
  const nav = navigator as NavigatorWithPrivacy;
  const dnt = nav.doNotTrack ?? (window as WindowWithDnt).doNotTrack ?? nav.msDoNotTrack;
  return nav.globalPrivacyControl === true || dnt === "1" || dnt === "yes";
}

function isAutomatedBrowser(): boolean {
  return navigator.webdriver === true || CLIENT_BOT_PATTERN.test(navigator.userAgent);
}

export function isAnalyticsOptedOut(): boolean {
  return readStorage(OPT_OUT_KEY) === "1";
}

export function setAnalyticsOptOut(optOut: boolean): void {
  writeStorage(OPT_OUT_KEY, optOut ? "1" : null);
}

function wasRecentlyTracked(path: string, now: number): boolean {
  let recent: Record<string, number> = {};
  try {
    const parsed: unknown = JSON.parse(readStorage(RECENT_VIEWS_KEY) ?? "{}");
    if (parsed && typeof parsed === "object") recent = parsed as Record<string, number>;
  } catch {
    recent = {};
  }

  const fresh = Object.fromEntries(
    Object.entries(recent).filter(([, at]) => typeof at === "number" && now - at < DEDUPE_WINDOW_MS),
  );
  const seen = path in fresh;
  if (!seen) fresh[path] = now;
  writeStorage(RECENT_VIEWS_KEY, JSON.stringify(fresh));
  return seen;
}

export function shouldTrack(path: string): boolean {
  if (path === "/admin" || path.startsWith("/admin/")) return false;
  if (isAnalyticsOptedOut() || hasPrivacySignal() || isAutomatedBrowser()) return false;
  return true;
}

export function trackPageView(path: string): void {
  if (!shouldTrack(path) || wasRecentlyTracked(path, Date.now())) return;

  const payload = JSON.stringify({
    visitorId: getVisitorId(),
    path,
    referrer: document.referrer || null,
  });

  fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
    credentials: "omit",
  }).catch(() => undefined);
}
