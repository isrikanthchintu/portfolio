import { type Attribution, clipText, EMPTY_ATTRIBUTION, TRACKING_LIMITS } from "@/lib/tracking/events";

const SESSION_KEY = "pf:session";
const VIEWED_PROJECTS_KEY = "pf:viewed-projects";
const SCROLL_MILESTONES_KEY = "pf:scroll-milestones";
const FIRED_ONCE_KEY = "pf:fired-once";

export interface VisitorSession {
  id: string;
  startedAt: number;
  attribution: Attribution;
}

function readSession(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    return;
  }
}

function readJson<T>(key: string, isValid: (value: unknown) => value is T, fallback: T): T {
  try {
    const parsed: unknown = JSON.parse(readSession(key) ?? "null");
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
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

function cleanParam(value: string | null): string | null {
  const trimmed = value ? clipText(value.trim(), TRACKING_LIMITS.maxAttributionValueLength) : "";
  return trimmed || null;
}

function captureAttribution(): Attribution {
  const params = new URLSearchParams(window.location.search);
  return {
    utmSource: cleanParam(params.get("utm_source")),
    utmMedium: cleanParam(params.get("utm_medium")),
    utmCampaign: cleanParam(params.get("utm_campaign")),
    ref: cleanParam(params.get("ref")),
    landingReferrer: cleanParam(document.referrer),
    landingPath: cleanParam(window.location.pathname),
  };
}

function isVisitorSession(value: unknown): value is VisitorSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<VisitorSession>;
  return typeof session.id === "string" && typeof session.startedAt === "number" && !!session.attribution;
}

let memorySession: VisitorSession | null = null;

export function ensureVisitorSession(): { session: VisitorSession; isNew: boolean } {
  const stored = readJson<VisitorSession | null>(
    SESSION_KEY,
    (value): value is VisitorSession | null => isVisitorSession(value),
    null,
  );
  if (stored) return { session: { ...stored, attribution: { ...EMPTY_ATTRIBUTION, ...stored.attribution } }, isNew: false };
  if (memorySession) return { session: memorySession, isNew: false };

  const session: VisitorSession = { id: randomUuid(), startedAt: Date.now(), attribution: captureAttribution() };
  memorySession = session;
  writeSession(SESSION_KEY, JSON.stringify(session));
  return { session, isNew: true };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function getViewedProjects(): string[] {
  return readJson(VIEWED_PROJECTS_KEY, isStringArray, []);
}

export function markProjectViewed(slug: string): boolean {
  const viewed = getViewedProjects();
  if (viewed.includes(slug)) return false;
  writeSession(VIEWED_PROJECTS_KEY, JSON.stringify([...viewed, slug].slice(-TRACKING_LIMITS.maxViewedProjects)));
  return true;
}

function isNumberRecord(value: unknown): value is Record<string, number[]> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function claimScrollMilestones(path: string, reached: readonly number[]): number[] {
  const all = readJson(SCROLL_MILESTONES_KEY, isNumberRecord, {});
  const done = Array.isArray(all[path]) ? all[path] : [];
  const fresh = reached.filter((milestone) => !done.includes(milestone));
  if (fresh.length > 0) writeSession(SCROLL_MILESTONES_KEY, JSON.stringify({ ...all, [path]: [...done, ...fresh] }));
  return fresh;
}

export function claimOnce(key: string): boolean {
  const fired = readJson(FIRED_ONCE_KEY, isStringArray, []);
  if (fired.includes(key)) return false;
  writeSession(FIRED_ONCE_KEY, JSON.stringify([...fired, key].slice(-100)));
  return true;
}
