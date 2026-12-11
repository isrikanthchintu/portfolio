import { after } from "next/server";
import { isBotUserAgent } from "@/lib/server/analyticsRequest";
import { enforceMemoryRateLimit, handleRouteError, rejectCrossOrigin } from "@/lib/server/guards";
import { getRequestHost, jsonError, PayloadError, payloadErrorResponse, readJsonBody } from "@/lib/server/http";
import { RATE_LIMITS } from "@/lib/server/rateLimit";
import { readVisitorContext } from "@/lib/server/requestContext";
import { parseTrackEvent } from "@/lib/server/trackingRequest";
import { getTrackingStore } from "@/lib/server/trackingStore";

const MAX_BODY_BYTES = 8 * 1024;

function accepted(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  if (isBotUserAgent(request.headers.get("user-agent"))) return accepted();
  if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return accepted();

  try {
    const limited = await enforceMemoryRateLimit(request, RATE_LIMITS.track);
    if (limited) return limited;

    const body = await readJsonBody(request, MAX_BODY_BYTES);
    const event = parseTrackEvent(body, getRequestHost(request));
    if (!event) return jsonError(400, "validation_failed", "Invalid event payload.");

    const enriched = { ...event, context: readVisitorContext(request), occurredAt: new Date().toISOString() };
    after(async () => {
      try {
        await getTrackingStore().saveEvent(enriched);
      } catch (error) {
        console.error("[track] could not store event", error);
      }
    });

    return accepted();
  } catch (error) {
    if (error instanceof PayloadError) return payloadErrorResponse(error);
    return handleRouteError(error, "track");
  }
}
