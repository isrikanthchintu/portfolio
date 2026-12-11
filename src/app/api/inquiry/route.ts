import { createHash } from "node:crypto";
import { after } from "next/server";
import { validateLead } from "@/lib/leads/validation";
import { enforceSharedRateLimit, handleRouteError, rejectCrossOrigin } from "@/lib/server/guards";
import { getRequestHost, jsonError, jsonOk, PayloadError, payloadErrorResponse, readJsonBody } from "@/lib/server/http";
import { notifyLead } from "@/lib/server/leadNotifications";
import { RATE_LIMITS } from "@/lib/server/rateLimit";
import { readVisitorContext } from "@/lib/server/requestContext";
import { assessSubmission, DUPLICATE_WINDOW_MINUTES } from "@/lib/server/spam";
import { parseLeadSessionContext } from "@/lib/server/trackingRequest";
import { getTrackingStore, type TimelineEntry } from "@/lib/server/trackingStore";
import { EMPTY_ATTRIBUTION } from "@/lib/tracking/events";

const MAX_BODY_BYTES = 8 * 1024;
const MIN_LEAD_FILL_MS = 2000;
const SUCCESS_MESSAGE = "Thanks! I'll follow up shortly.";

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  try {
    const limited = await enforceSharedRateLimit(request, RATE_LIMITS.inquiry);
    if (limited) return limited;

    const body = await readJsonBody(request, MAX_BODY_BYTES);

    const verdict = assessSubmission(body, MIN_LEAD_FILL_MS);
    if (verdict === "bot") return jsonOk({ message: SUCCESS_MESSAGE }, { status: 201 });
    if (verdict === "too-fast") {
      return jsonError(422, "too_fast", "That was quick. Please check your details, then send again.");
    }

    const validation = validateLead(body);
    if (!validation.ok) {
      const message = validation.errors.contact ?? validation.errors.note ?? "Please check your details.";
      return jsonError(422, "validation_failed", message);
    }

    const optedOut = request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1";
    const parsedSession = parseLeadSessionContext(body, getRequestHost(request));
    const session = optedOut
      ? { sessionId: null, visitorId: null, viewedProjects: [], attribution: { ...EMPTY_ATTRIBUTION }, path: parsedSession.path }
      : parsedSession;
    const context = readVisitorContext(request);
    const store = getTrackingStore();
    const input = validation.data;

    let timeline: TimelineEntry[] = [];
    if (session.sessionId) {
      timeline = await store.getSessionTimeline(session.sessionId).catch((error: unknown) => {
        console.error("[inquiry] could not load session timeline", error);
        return [];
      });
    }

    const contentHash = createHash("sha256").update(`${input.contact.value}\n${input.intent}`).digest("hex");
    const saved = await store.saveLead({ ...input, session, context, timeline, contentHash }, DUPLICATE_WINDOW_MINUTES);

    if (!saved.isDuplicate) {
      const receivedAt = new Date();
      after(async () => {
        const status = await notifyLead({
          id: saved.id,
          contact: input.contact,
          note: input.note,
          intent: input.intent,
          source: input.source,
          pagePath: session.path,
          viewedProjects: session.viewedProjects,
          attribution: session.attribution,
          context,
          timeline,
          receivedAt,
        });
        await store.recordLeadNotification(saved.id, status);
      });
    }

    return jsonOk({ message: SUCCESS_MESSAGE }, { status: 201 });
  } catch (error) {
    if (error instanceof PayloadError) return payloadErrorResponse(error);
    return handleRouteError(error, "inquiry");
  }
}
