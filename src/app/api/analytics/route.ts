import { detectDeviceType, isBotUserAgent, PAGE_VIEW_DEDUPE_MINUTES, parsePageView } from "@/lib/server/analyticsRequest";
import { enforceRateLimit, handleRouteError, rejectCrossOrigin } from "@/lib/server/guards";
import { getRequestHost, jsonError, PayloadError, payloadErrorResponse, readJsonBody } from "@/lib/server/http";
import { RATE_LIMITS } from "@/lib/server/rateLimit";
import { getServiceClient } from "@/lib/server/supabase";

const MAX_BODY_BYTES = 4 * 1024;

function accepted(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  const userAgent = request.headers.get("user-agent");
  if (isBotUserAgent(userAgent)) return accepted();
  if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return accepted();

  try {
    const limited = await enforceRateLimit(request, RATE_LIMITS.analytics);
    if (limited) return limited;

    const body = await readJsonBody(request, MAX_BODY_BYTES);
    const pageView = parsePageView(body, getRequestHost(request));
    if (!pageView) return jsonError(400, "validation_failed", "Invalid page view payload.");

    const { error } = await getServiceClient().rpc("record_page_view", {
      p_visitor_id: pageView.visitorId,
      p_page_url: pageView.path,
      p_referrer: pageView.referrer,
      p_device_type: detectDeviceType(userAgent),
      p_dedupe_minutes: PAGE_VIEW_DEDUPE_MINUTES,
    });
    if (error) throw error;

    return accepted();
  } catch (error) {
    if (error instanceof PayloadError) return payloadErrorResponse(error);
    return handleRouteError(error, "analytics");
  }
}
