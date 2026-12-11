import { sanitizeSingleLine } from "@/lib/contact/validation";
import { projects } from "@/data/portfolio";
import {
  type Attribution,
  clipText,
  EMPTY_ATTRIBUTION,
  isTrackEventName,
  type TrackEventName,
  type TrackMetadata,
  TRACKING_LIMITS,
} from "@/lib/tracking/events";
import { normalizePagePath, normalizeReferrer, UUID_PATTERN } from "./analyticsRequest";

export interface TrackEventInput {
  name: TrackEventName;
  sessionId: string;
  visitorId: string | null;
  path: string;
  referrer: string | null;
  attribution: Attribution;
  screen: string | null;
  language: string | null;
  metadata: TrackMetadata;
}

export interface LeadSessionContext {
  sessionId: string | null;
  visitorId: string | null;
  viewedProjects: string[];
  attribution: Attribution;
  path: string | null;
}

const SCREEN_PATTERN = /^\d{2,5}x\d{2,5}$/;
const LANGUAGE_PATTERN = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{1,8}){0,3}$/;
const METADATA_KEY_PATTERN = new RegExp(`^[a-zA-Z][a-zA-Z0-9_]{0,${TRACKING_LIMITS.maxMetadataKeyLength - 1}}$`);
const KNOWN_PROJECT_SLUGS = new Set(projects.map((project) => project.slug));

function asRecord(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
}

function parseUuid(raw: unknown): string | null {
  return typeof raw === "string" && UUID_PATTERN.test(raw) ? raw.toLowerCase() : null;
}

function parseShortText(raw: unknown, maxLength: number): string | null {
  const text = clipText(sanitizeSingleLine(raw), maxLength);
  return text || null;
}

export function parseAttribution(raw: unknown, ownHost: string | null): Attribution {
  const body = asRecord(raw);
  if (!body) return { ...EMPTY_ATTRIBUTION };
  const max = TRACKING_LIMITS.maxAttributionValueLength;

  return {
    utmSource: parseShortText(body.utmSource, max),
    utmMedium: parseShortText(body.utmMedium, max),
    utmCampaign: parseShortText(body.utmCampaign, max),
    ref: parseShortText(body.ref, max),
    landingReferrer: normalizeReferrer(body.landingReferrer, ownHost),
    landingPath: normalizePagePath(body.landingPath),
  };
}

export function parseMetadata(raw: unknown): TrackMetadata | null {
  if (raw === undefined || raw === null) return {};
  const body = asRecord(raw);
  if (!body) return null;

  const entries = Object.entries(body);
  if (entries.length > TRACKING_LIMITS.maxMetadataKeys) return null;

  const metadata: TrackMetadata = {};
  for (const [key, value] of entries) {
    if (!METADATA_KEY_PATTERN.test(key)) return null;
    if (typeof value === "boolean") metadata[key] = value;
    else if (typeof value === "number" && Number.isFinite(value)) metadata[key] = value;
    else if (typeof value === "string") metadata[key] = clipText(sanitizeSingleLine(value), TRACKING_LIMITS.maxMetadataValueLength);
    else return null;
  }
  return metadata;
}

export function parseTrackEvent(raw: unknown, ownHost: string | null): TrackEventInput | null {
  const body = asRecord(raw);
  if (!body || !isTrackEventName(body.name)) return null;

  const sessionId = parseUuid(body.sessionId);
  const path = normalizePagePath(body.path);
  const metadata = parseMetadata(body.metadata);
  if (!sessionId || !path || !metadata) return null;

  const screen = typeof body.screen === "string" && SCREEN_PATTERN.test(body.screen) ? body.screen : null;
  const language =
    typeof body.language === "string" && body.language.length <= 35 && LANGUAGE_PATTERN.test(body.language)
      ? body.language
      : null;

  return {
    name: body.name,
    sessionId,
    visitorId: parseUuid(body.visitorId),
    path,
    referrer: normalizeReferrer(body.referrer, ownHost),
    attribution: parseAttribution(body.attribution, ownHost),
    screen,
    language,
    metadata,
  };
}

export function parseViewedProjects(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set(raw.filter((slug): slug is string => typeof slug === "string" && KNOWN_PROJECT_SLUGS.has(slug)));
  return [...unique].slice(0, TRACKING_LIMITS.maxViewedProjects);
}

export function parseLeadSessionContext(raw: unknown, ownHost: string | null): LeadSessionContext {
  const body = asRecord(raw) ?? {};
  return {
    sessionId: parseUuid(body.sessionId),
    visitorId: parseUuid(body.visitorId),
    viewedProjects: parseViewedProjects(body.viewedProjects),
    attribution: parseAttribution(body.attribution, ownHost),
    path: normalizePagePath(body.path),
  };
}
