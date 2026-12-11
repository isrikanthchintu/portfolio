import type { LeadIntent, LeadSource } from "@/lib/leads/validation";
import type { Attribution } from "@/lib/tracking/events";
import { jsonRequest, requestJson, type ApiResult } from "./apiClient";

export interface LeadSubmission {
  contact: string;
  note: string;
  intent: LeadIntent;
  source: LeadSource;
  sessionId: string | null;
  visitorId: string | null;
  viewedProjects: string[];
  attribution: Attribution | null;
  path: string;
  website: string;
  elapsedMs: number;
}

export function submitLead(submission: LeadSubmission): Promise<ApiResult<{ message: string }>> {
  return requestJson<{ message: string }>("/api/inquiry", jsonRequest("POST", submission));
}
