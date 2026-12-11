"use client";

import { type RefObject, useEffect } from "react";
import { isTrackingAllowed, trackEvent } from "@/services/trackingService";
import { markProjectViewed } from "@/services/visitorSession";

const VIEW_THRESHOLD = 0.5;

export function recordProjectInterest(slug: string, projectName: string): void {
  if (!isTrackingAllowed()) return;
  if (markProjectViewed(slug)) trackEvent("project_view", { projectSlug: slug, projectName });
}

export function useProjectViewTracking(ref: RefObject<HTMLElement | null>, slug: string, projectName: string): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined" || !isTrackingAllowed()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= VIEW_THRESHOLD)) {
          recordProjectInterest(slug, projectName);
          observer.disconnect();
        }
      },
      { threshold: VIEW_THRESHOLD },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, slug, projectName]);
}
