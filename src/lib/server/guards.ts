import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { unstable_rethrow } from "next/navigation";
import { ConfigError, getRateLimitSecret, hasRateLimitSecret, isSupabaseConfigured } from "./env";
import { getClientIp, isSameOrigin, jsonError } from "./http";
import { memoryRateLimitSecret, memoryRateLimitStore } from "./memoryRateLimit";
import { consumeRateLimit, type RateLimitRule, type RateLimitStore } from "./rateLimit";
import { createSessionClient, getServiceClient } from "./supabase";

function supabaseRateLimitStore(): RateLimitStore {
  return {
    async increment(key, windowStart) {
      const { data, error } = await getServiceClient().rpc("hit_rate_limit", {
        p_key: key,
        p_window_start: windowStart.toISOString(),
      });
      if (error) throw error;
      return Number(data);
    },
  };
}

export function rejectCrossOrigin(request: Request): Response | null {
  return isSameOrigin(request) ? null : jsonError(403, "forbidden_origin", "Cross-origin requests are not allowed.");
}

export async function enforceRateLimit(
  request: Request,
  rule: RateLimitRule,
  store: RateLimitStore = supabaseRateLimitStore(),
  secret: string = getRateLimitSecret(),
): Promise<Response | null> {
  const result = await consumeRateLimit(store, rule, getClientIp(request), secret);
  if (result.allowed) return null;

  return jsonError(
    429,
    "rate_limited",
    "Too many requests. Please wait a while and try again.",
    { retryAfterSeconds: result.retryAfterSeconds },
    { "Retry-After": String(result.retryAfterSeconds) },
  );
}

export function enforceMemoryRateLimit(request: Request, rule: RateLimitRule): Promise<Response | null> {
  return enforceRateLimit(request, rule, memoryRateLimitStore, memoryRateLimitSecret);
}

export function enforceSharedRateLimit(request: Request, rule: RateLimitRule): Promise<Response | null> {
  if (isSupabaseConfigured() && hasRateLimitSecret()) return enforceRateLimit(request, rule);
  return enforceMemoryRateLimit(request, rule);
}

export type AdminContext = { supabase: SupabaseClient; user: User };

export async function requireAdmin(): Promise<AdminContext | Response> {
  const supabase = await createSessionClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return jsonError(401, "unauthorized", "Your session has expired. Please sign in again.");

  const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
  if (adminError) throw adminError;
  if (isAdmin !== true) return jsonError(403, "forbidden", "This account does not have admin access.");

  return { supabase, user };
}

export function handleRouteError(error: unknown, context: string): Response {
  unstable_rethrow(error);

  if (error instanceof ConfigError) {
    console.error(`[${context}] configuration error: ${error.message}`);
    return jsonError(503, "service_unavailable", "This service is not configured yet. Please try again later.");
  }

  console.error(`[${context}] unexpected error`, error);
  return jsonError(500, "server_error", "Something went wrong on our side. Please try again.");
}

export function isPermissionError(error: { code?: string } | null): boolean {
  return error?.code === "42501";
}
