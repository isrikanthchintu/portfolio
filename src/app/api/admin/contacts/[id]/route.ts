import type { NextRequest } from "next/server";
import { UUID_PATTERN } from "@/lib/server/contactQueries";
import { handleRouteError, rejectCrossOrigin, requireAdmin } from "@/lib/server/guards";
import { jsonError, jsonOk, PayloadError, payloadErrorResponse, readJsonBody } from "@/lib/server/http";
import { isContactStatus } from "@/types/admin";

const MAX_BODY_BYTES = 1024;

function notFound(): Response {
  return jsonError(404, "not_found", "This enquiry no longer exists.");
}

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/admin/contacts/[id]">) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  try {
    const admin = await requireAdmin();
    if (admin instanceof Response) return admin;

    const { id } = await ctx.params;
    if (!UUID_PATTERN.test(id)) return notFound();

    const body = await readJsonBody(request, MAX_BODY_BYTES);
    const status = body && typeof body === "object" ? (body as Record<string, unknown>).status : undefined;
    if (!isContactStatus(status)) {
      return jsonError(422, "validation_failed", "Status must be New, Contacted or Completed.");
    }

    const { data, error } = await admin.supabase
      .from("contact_requests")
      .update({ status })
      .eq("id", id)
      .select("id, status, updated_at")
      .maybeSingle();

    if (error) throw error;
    if (!data) return notFound();

    return jsonOk({ contact: data });
  } catch (error) {
    if (error instanceof PayloadError) return payloadErrorResponse(error);
    return handleRouteError(error, "admin-contact-update");
  }
}

export async function DELETE(request: NextRequest, ctx: RouteContext<"/api/admin/contacts/[id]">) {
  const crossOrigin = rejectCrossOrigin(request);
  if (crossOrigin) return crossOrigin;

  try {
    const admin = await requireAdmin();
    if (admin instanceof Response) return admin;

    const { id } = await ctx.params;
    if (!UUID_PATTERN.test(id)) return notFound();

    const { data, error } = await admin.supabase.from("contact_requests").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data?.length) return notFound();

    return jsonOk({ id });
  } catch (error) {
    return handleRouteError(error, "admin-contact-delete");
  }
}
