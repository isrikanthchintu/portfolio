import type { TrackEventName, TrackMetadata } from "@/lib/tracking/events";
import { getVisitorId, shouldTrack } from "./analyticsService";
import { ensureVisitorSession, getViewedProjects } from "./visitorSession";

const TRACK_ENDPOINT = "/api/track";

type ThirdPartyWindow = Window & {
  gtag?: (command: "event", name: string, params?: TrackMetadata) => void;
  clarity?: (command: "event", name: string) => void;
};

export function isTrackingAllowed(): boolean {
  if (typeof window === "undefined") return false;
  return shouldTrack(window.location.pathname);
}

function queueBeacon(body: string): boolean {
  if (typeof navigator.sendBeacon !== "function") return false;
  try {
    return navigator.sendBeacon(TRACK_ENDPOINT, new Blob([body], { type: "application/json" }));
  } catch {
    return false;
  }
}

function send(body: string): void {
  if (queueBeacon(body)) return;

  fetch(TRACK_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
    credentials: "omit",
  }).catch(() => undefined);
}

function forwardToThirdParties(name: TrackEventName, metadata: TrackMetadata): void {
  const tools = window as ThirdPartyWindow;
  try {
    tools.gtag?.("event", name, metadata);
    tools.clarity?.("event", name);
  } catch {
    return;
  }
}

export function trackEvent(name: TrackEventName, metadata: TrackMetadata = {}): void {
  if (!isTrackingAllowed()) return;

  const { session } = ensureVisitorSession();
  send(
    JSON.stringify({
      name,
      sessionId: session.id,
      visitorId: getVisitorId(),
      path: window.location.pathname,
      referrer: document.referrer || null,
      attribution: session.attribution,
      screen: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language,
      metadata,
    }),
  );
  forwardToThirdParties(name, metadata);
}

export function getLeadContext() {
  if (!isTrackingAllowed()) return { sessionId: null, visitorId: null, viewedProjects: [], attribution: null };
  const { session } = ensureVisitorSession();
  return {
    sessionId: session.id,
    visitorId: getVisitorId(),
    viewedProjects: getViewedProjects(),
    attribution: session.attribution,
  };
}
