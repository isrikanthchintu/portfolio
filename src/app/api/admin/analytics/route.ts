import type { NextRequest } from "next/server";
import { getAnalyticsTimeZone } from "@/lib/server/env";
import { handleRouteError, isPermissionError, requireAdmin } from "@/lib/server/guards";
import { jsonError, jsonOk } from "@/lib/server/http";
import { ANALYTICS_RANGES, type AnalyticsRange, type AnalyticsSummary } from "@/types/admin";

function parseRange(raw: string | null): AnalyticsRange {
  const days = Number(raw);
  return (ANALYTICS_RANGES as readonly number[]).includes(days) ? (days as AnalyticsRange) : 30;
}

export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    if (admin instanceof Response) return admin;

    const { data, error } = await admin.supabase.rpc("admin_analytics", {
      p_time_zone: getAnalyticsTimeZone(),
      p_days: parseRange(request.nextUrl.searchParams.get("days")),
    });

    if (isPermissionError(error)) return jsonError(403, "forbidden", "This account does not have admin access.");
    if (error) throw error;

    return jsonOk({ summary: data as AnalyticsSummary });
  } catch (error) {
    return handleRouteError(error, "admin-analytics");
  }
}
