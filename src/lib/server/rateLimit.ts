import { createHmac } from "node:crypto";

export interface RateLimitRule {
  scope: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitStore {
  increment(key: string, windowStart: Date): Promise<number>;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export const RATE_LIMITS = {
  contact: { scope: "contact", limit: 5, windowSeconds: 60 * 60 },
  analytics: { scope: "analytics", limit: 60, windowSeconds: 60 },
  adminLogin: { scope: "admin-login", limit: 10, windowSeconds: 15 * 60 },
  track: { scope: "track", limit: 120, windowSeconds: 60 },
  inquiry: { scope: "inquiry", limit: 5, windowSeconds: 60 * 60 },
} as const satisfies Record<string, RateLimitRule>;

export function windowStartFor(nowMs: number, windowSeconds: number): Date {
  const windowMs = windowSeconds * 1000;
  return new Date(Math.floor(nowMs / windowMs) * windowMs);
}

export function rateLimitKey(scope: string, clientId: string, secret: string): string {
  const digest = createHmac("sha256", secret).update(`${scope}:${clientId}`).digest("hex");
  return `${scope}:${digest}`;
}

export async function consumeRateLimit(
  store: RateLimitStore,
  rule: RateLimitRule,
  clientId: string,
  secret: string,
  nowMs: number = Date.now(),
): Promise<RateLimitResult> {
  const windowStart = windowStartFor(nowMs, rule.windowSeconds);
  const hits = await store.increment(rateLimitKey(rule.scope, clientId, secret), windowStart);
  const windowEndsMs = windowStart.getTime() + rule.windowSeconds * 1000;

  return {
    allowed: hits <= rule.limit,
    limit: rule.limit,
    remaining: Math.max(0, rule.limit - hits),
    retryAfterSeconds: Math.max(1, Math.ceil((windowEndsMs - nowMs) / 1000)),
  };
}
