import { after } from "next/server";
import { validateContact } from "@/lib/contact/validation";
import { sendContactNotification } from "@/lib/server/email";
import { enforceRateLimit, handleRouteError, rejectCrossOrigin } from "@/lib/server/guards";
import { jsonError, jsonOk, PayloadError, payloadErrorResponse, readJsonBody } from "@/lib/server/http";
import { RATE_LIMITS } from "@/lib/server/rateLimit";
import { assessSubmission, contactContentHash, DUPLICATE_WINDOW_MINUTES } from "@/lib/server/spam";
import { getServiceClient } from "@/lib/server/supabase";

const MAX_BODY_BYTES = 16 * 1024;
const SUCCESS_MESSAGE = "Thanks for reaching out. Your message has been sent and I'll get back to you soon.";

interface SubmitResult {
  request_id: string;
  is_duplicate: boolean;
}

async function recordNotificationOutcome(requestId: string, outcome: "sent" | "failed") {
  const { error } = await getServiceClient()
    .from("contact_requests")
    .update({ email_status: outcome })
    .eq("id", requestId);
  if (error) console.error("[contact] could not record email status", error);
}

export async function POST(request: Request) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  try {
    const limited = await enforceRateLimit(request, RATE_LIMITS.contact);
    if (limited) return limited;

    const body = await readJsonBody(request, MAX_BODY_BYTES);

    const verdict = assessSubmission(body);
    if (verdict === "bot") return jsonOk({ message: SUCCESS_MESSAGE }, { status: 201 });
    if (verdict === "too-fast") {
      return jsonError(422, "too_fast", "That was quick. Please take a moment to review your message, then send it again.");
    }

    const validation = validateContact(body);
    if (!validation.ok) {
      return jsonError(422, "validation_failed", "Please correct the highlighted fields.", { fields: validation.errors });
    }

    const input = validation.data;
    const { data, error } = await getServiceClient()
      .rpc("submit_contact_request", {
        p_name: input.name,
        p_email: input.email,
        p_phone: input.phone,
        p_subject: input.subject,
        p_message: input.message,
        p_content_hash: contactContentHash(input),
        p_dedupe_minutes: DUPLICATE_WINDOW_MINUTES,
      })
      .single<SubmitResult>();

    if (error || !data) throw error ?? new Error("submit_contact_request returned no row");

    if (!data.is_duplicate) {
      const requestId = data.request_id;
      const receivedAt = new Date();
      after(async () => {
        const outcome = await sendContactNotification(requestId, input, receivedAt);
        await recordNotificationOutcome(requestId, outcome);
      });
    }

    return jsonOk({ message: SUCCESS_MESSAGE }, { status: 201 });
  } catch (error) {
    if (error instanceof PayloadError) return payloadErrorResponse(error);
    return handleRouteError(error, "contact");
  }
}
