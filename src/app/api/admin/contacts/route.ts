import type { NextRequest } from "next/server";
import { listContacts, parseContactFilters, parsePagination } from "@/lib/server/contactQueries";
import { handleRouteError, isPermissionError, requireAdmin } from "@/lib/server/guards";
import { jsonError, jsonOk } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (admin instanceof Response) return admin;

    const params = request.nextUrl.searchParams;
    const filters = parseContactFilters(params);
    const { page, pageSize } = parsePagination(params);
    const { rows, total } = await listContacts(admin.supabase, filters, pageSize, (page - 1) * pageSize);

    return jsonOk({ result: { rows, total, page, pageSize } });
  } catch (error) {
    if (isPermissionError(error as { code?: string })) {
      return jsonError(403, "forbidden", "This account does not have admin access.");
    }
    return handleRouteError(error, "admin-contacts");
  }
}
