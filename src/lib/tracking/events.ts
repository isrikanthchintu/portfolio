export const TRACK_EVENT_NAMES = [
  "session_start",
  "scroll_depth",
  "project_view",
  "case_study_expand",
  "project_demo_click",
  "project_repo_click",
  "resume_download",
  "contact_copy",
  "outbound_social_click",
  "lead_intent_select",
  "lead_submit",
] as const;

export type TrackEventName = (typeof TRACK_EVENT_NAMES)[number];

export type TrackMetadataValue = string | number | boolean;
export type TrackMetadata = Record<string, TrackMetadataValue>;

export const SCROLL_MILESTONES = [25, 50, 75, 100] as const;

export const TRACKING_LIMITS = {
  maxMetadataKeys: 12,
  maxMetadataKeyLength: 40,
  maxMetadataValueLength: 200,
  maxAttributionValueLength: 100,
  maxViewedProjects: 10,
} as const;

export interface Attribution {
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  ref: string | null;
  landingReferrer: string | null;
  landingPath: string | null;
}

export const EMPTY_ATTRIBUTION: Attribution = {
  utmSource: null,
  utmMedium: null,
  utmCampaign: null,
  ref: null,
  landingReferrer: null,
  landingPath: null,
};

export const TRACK_DATA_ATTRIBUTE = "data-track";
export const TRACK_PROP_PREFIX = "data-track-";

const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

export function stripLoneSurrogates(value: string): string {
  return value.replace(LONE_SURROGATE, "");
}

export function clipText(value: string, maxCodePoints: number): string {
  return Array.from(stripLoneSurrogates(value)).slice(0, maxCodePoints).join("");
}

export function isTrackEventName(value: unknown): value is TrackEventName {
  return typeof value === "string" && (TRACK_EVENT_NAMES as readonly string[]).includes(value);
}

function toKebabCase(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function toCamelCase(key: string): string {
  return key.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

export function trackAttributes(name: TrackEventName, metadata: Record<string, string> = {}): Record<string, string> {
  const attributes: Record<string, string> = { [TRACK_DATA_ATTRIBUTE]: name };
  for (const [key, value] of Object.entries(metadata)) {
    attributes[`${TRACK_PROP_PREFIX}${toKebabCase(key)}`] = value;
  }
  return attributes;
}
