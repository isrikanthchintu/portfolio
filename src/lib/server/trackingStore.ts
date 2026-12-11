import "server-only";
import { randomUUID } from "node:crypto";
import type { LeadInput } from "@/lib/leads/validation";
import type { TrackMetadata } from "@/lib/tracking/events";
import { getEventsWebhookUrl, isSupabaseConfigured } from "./env";
import type { VisitorContext } from "./requestContext";
import { getServiceClient } from "./supabase";
import type { LeadSessionContext, TrackEventInput } from "./trackingRequest";

export type EnrichedEvent = TrackEventInput & { context: VisitorContext; occurredAt: string };

export interface TimelineEntry {
  name: string;
  path: string;
  metadata: TrackMetadata;
  occurredAt: string;
}

export type LeadRecord = LeadInput & {
  session: LeadSessionContext;
  context: VisitorContext;
  timeline: TimelineEntry[];
  contentHash: string;
};

export type LeadNotificationStatus = "sent" | "failed" | "skipped";

export interface TrackingStore {
  kind: "supabase" | "console";
  saveEvent(event: EnrichedEvent): Promise<void>;
  getSessionTimeline(sessionId: string): Promise<TimelineEntry[]>;
  saveLead(lead: LeadRecord, dedupeMinutes: number): Promise<{ id: string; isDuplicate: boolean }>;
  recordLeadNotification(leadId: string, status: LeadNotificationStatus): Promise<void>;
}

export const TIMELINE_LIMIT = 50;
const WEBHOOK_TIMEOUT_MS = 5_000;
const MAX_MEMORY_SESSIONS = 500;

function eventRow(event: EnrichedEvent) {
  return {
    session_id: event.sessionId,
    visitor_id: event.visitorId,
    event_name: event.name,
    path: event.path,
    referrer: event.referrer,
    utm_source: event.attribution.utmSource,
    utm_medium: event.attribution.utmMedium,
    utm_campaign: event.attribution.utmCampaign,
    ref: event.attribution.ref,
    landing_referrer: event.attribution.landingReferrer,
    landing_path: event.attribution.landingPath,
    screen: event.screen,
    language: event.language,
    metadata: event.metadata,
    country: event.context.country,
    region: event.context.region,
    city: event.context.city,
    asn: event.context.asn,
    device_type: event.context.deviceType,
    os: event.context.os,
    browser: event.context.browser,
    occurred_at: event.occurredAt,
  };
}

function leadPayload(lead: LeadRecord) {
  return {
    contact_type: lead.contact.type,
    contact: lead.contact.value,
    note: lead.note,
    intent: lead.intent,
    source: lead.source,
    session_id: lead.session.sessionId,
    visitor_id: lead.session.visitorId,
    viewed_projects: lead.session.viewedProjects,
    utm_source: lead.session.attribution.utmSource,
    utm_medium: lead.session.attribution.utmMedium,
    utm_campaign: lead.session.attribution.utmCampaign,
    ref: lead.session.attribution.ref,
    landing_referrer: lead.session.attribution.landingReferrer,
    landing_path: lead.session.attribution.landingPath,
    page_path: lead.session.path,
    country: lead.context.country,
    region: lead.context.region,
    city: lead.context.city,
    asn: lead.context.asn,
    device_type: lead.context.deviceType,
    os: lead.context.os,
    browser: lead.context.browser,
    timeline: lead.timeline,
  };
}

function toTimelineEntry(event: EnrichedEvent): TimelineEntry {
  return { name: event.name, path: event.path, metadata: event.metadata, occurredAt: event.occurredAt };
}

const supabaseStore: TrackingStore = {
  kind: "supabase",

  async saveEvent(event) {
    const { error } = await getServiceClient().from("visitor_events").insert(eventRow(event));
    if (error) throw error;
  },

  async getSessionTimeline(sessionId) {
    const { data, error } = await getServiceClient()
      .from("visitor_events")
      .select("event_name, path, metadata, occurred_at")
      .eq("session_id", sessionId)
      .order("occurred_at", { ascending: false })
      .limit(TIMELINE_LIMIT);
    if (error) throw error;
    return (data ?? [])
      .map((row) => ({
        name: String(row.event_name),
        path: String(row.path),
        metadata: (row.metadata ?? {}) as TrackMetadata,
        occurredAt: String(row.occurred_at),
      }))
      .reverse();
  },

  async saveLead(lead, dedupeMinutes) {
    const { data, error } = await getServiceClient()
      .rpc("submit_lead", { p_lead: leadPayload(lead), p_content_hash: lead.contentHash, p_dedupe_minutes: dedupeMinutes })
      .single<{ lead_id: string; is_duplicate: boolean }>();
    if (error || !data) throw error ?? new Error("submit_lead returned no row");
    return { id: data.lead_id, isDuplicate: data.is_duplicate };
  },

  async recordLeadNotification(leadId, status) {
    const { error } = await getServiceClient().from("leads").update({ notification_status: status }).eq("id", leadId);
    if (error) console.error("[inquiry] could not record notification status", error);
  },
};

function createConsoleStore(): TrackingStore {
  const timelines = new Map<string, TimelineEntry[]>();
  const recentLeads = new Map<string, { id: string; at: number }>();

  return {
    kind: "console",

    async saveEvent(event) {
      console.info(`[track] ${JSON.stringify(eventRow(event))}`);

      const entries = timelines.get(event.sessionId) ?? [];
      timelines.delete(event.sessionId);
      timelines.set(event.sessionId, [...entries, toTimelineEntry(event)].slice(-TIMELINE_LIMIT));
      if (timelines.size > MAX_MEMORY_SESSIONS) timelines.delete(timelines.keys().next().value as string);

      const webhook = getEventsWebhookUrl();
      if (!webhook) return;
      try {
        await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "visitor_event", event: eventRow(event) }),
          signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
        });
      } catch (error) {
        console.error("[track] events webhook failed", error);
      }
    },

    async getSessionTimeline(sessionId) {
      return timelines.get(sessionId) ?? [];
    },

    async saveLead(lead, dedupeMinutes) {
      const now = Date.now();
      const previous = recentLeads.get(lead.contentHash);
      if (previous && now - previous.at < dedupeMinutes * 60_000) return { id: previous.id, isDuplicate: true };

      const id = randomUUID();
      recentLeads.set(lead.contentHash, { id, at: now });
      console.info(`[inquiry] ${JSON.stringify({ id, ...leadPayload(lead) })}`);
      return { id, isDuplicate: false };
    },

    async recordLeadNotification(leadId, status) {
      console.info(`[inquiry] lead ${leadId} notification ${status}`);
    },
  };
}

let consoleStore: TrackingStore | null = null;

export function getTrackingStore(): TrackingStore {
  if (isSupabaseConfigured()) return supabaseStore;
  consoleStore ??= createConsoleStore();
  return consoleStore;
}
