"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { personal } from "@/data/portfolio";
import {
  isTrackEventName,
  SCROLL_MILESTONES,
  toCamelCase,
  TRACK_DATA_ATTRIBUTE,
  TRACK_PROP_PREFIX,
  type TrackMetadata,
} from "@/lib/tracking/events";
import { isTrackingAllowed, trackEvent } from "@/services/trackingService";
import { claimScrollMilestones, ensureVisitorSession } from "@/services/visitorSession";

const linkedInUrl = personal.socials.find((s) => s.kind === "linkedin")?.href ?? null;

function readTrackMetadata(element: Element): TrackMetadata {
  const metadata: TrackMetadata = {};
  for (const attribute of Array.from(element.attributes)) {
    if (attribute.name.startsWith(TRACK_PROP_PREFIX)) {
      metadata[toCamelCase(attribute.name.slice(TRACK_PROP_PREFIX.length))] = attribute.value;
    }
  }
  return metadata;
}

function handleTrackedClick(event: MouseEvent): void {
  if (event.type === "auxclick" && event.button !== 1) return;
  const target = event.target instanceof Element ? event.target.closest(`[${TRACK_DATA_ATTRIBUTE}]`) : null;
  const name = target?.getAttribute(TRACK_DATA_ATTRIBUTE);
  if (!target || !isTrackEventName(name)) return;
  trackEvent(name, readTrackMetadata(target));
}

function handleCopy(): void {
  const selected = window.getSelection()?.toString() ?? "";
  if (selected.includes(personal.email)) trackEvent("contact_copy", { channel: "email", method: "selection" });
  else if (linkedInUrl && selected.includes(linkedInUrl.replace(/^https?:\/\//, ""))) {
    trackEvent("contact_copy", { channel: "linkedin", method: "selection" });
  }
}

function scrollPercent(): number {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  if (scrollable <= 0) return 100;
  return Math.min(100, Math.round((window.scrollY / scrollable) * 100));
}

export function BehaviorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!isTrackingAllowed()) return;
    const { session, isNew } = ensureVisitorSession();
    if (isNew) {
      trackEvent("session_start", {
        hasUtm: Boolean(session.attribution.utmSource || session.attribution.utmCampaign),
        hasRef: Boolean(session.attribution.ref),
      });
    }

    document.addEventListener("click", handleTrackedClick, { capture: true });
    document.addEventListener("auxclick", handleTrackedClick, { capture: true });
    document.addEventListener("copy", handleCopy);
    return () => {
      document.removeEventListener("click", handleTrackedClick, { capture: true });
      document.removeEventListener("auxclick", handleTrackedClick, { capture: true });
      document.removeEventListener("copy", handleCopy);
    };
  }, []);

  useEffect(() => {
    if (!pathname || !isTrackingAllowed()) return;
    let frame = 0;

    const evaluate = () => {
      frame = 0;
      const percent = scrollPercent();
      const reached = SCROLL_MILESTONES.filter((milestone) => percent >= milestone);
      for (const milestone of claimScrollMilestones(pathname, reached)) {
        trackEvent("scroll_depth", { depth: milestone });
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(evaluate);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
