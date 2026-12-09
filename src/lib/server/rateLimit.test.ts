import { describe, expect, it } from "vitest";
import { consumeRateLimit, RATE_LIMITS, rateLimitKey, type RateLimitStore, windowStartFor } from "./rateLimit";

const SECRET = "test-secret-that-is-at-least-32-characters";

function memoryStore(): RateLimitStore & { keys: () => string[] } {
  const hits = new Map<string, number>();
  return {
    async increment(key, windowStart) {
      const id = `${key}|${windowStart.toISOString()}`;
      const next = (hits.get(id) ?? 0) + 1;
      hits.set(id, next);
      return next;
    },
    keys: () => [...hits.keys()],
  };
}

describe("windowStartFor", () => {
  it("aligns timestamps to the start of the window", () => {
    const now = Date.UTC(2026, 11, 8, 10, 37, 12);
    expect(windowStartFor(now, 3600).toISOString()).toBe("2026-12-08T10:00:00.000Z");
    expect(windowStartFor(now, 60).toISOString()).toBe("2026-12-08T10:37:00.000Z");
  });
});

describe("rateLimitKey", () => {
  it("never contains the raw client identifier", () => {
    const key = rateLimitKey("contact", "203.0.113.7", SECRET);
    expect(key).not.toContain("203.0.113.7");
    expect(key.startsWith("contact:")).toBe(true);
  });

  it("is stable for the same input and differs by scope and secret", () => {
    const a = rateLimitKey("contact", "203.0.113.7", SECRET);
    expect(rateLimitKey("contact", "203.0.113.7", SECRET)).toBe(a);
    expect(rateLimitKey("analytics", "203.0.113.7", SECRET)).not.toBe(a);
    expect(rateLimitKey("contact", "203.0.113.7", `${SECRET}x`)).not.toBe(a);
  });
});

describe("consumeRateLimit", () => {
  it("allows up to the limit and blocks the next request", async () => {
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 8, 10, 15, 0);
    const results = [];
    for (let i = 0; i < 6; i += 1) {
      results.push(await consumeRateLimit(store, RATE_LIMITS.contact, "203.0.113.7", SECRET, now));
    }
    expect(results.slice(0, 5).every((r) => r.allowed)).toBe(true);
    expect(results[4].remaining).toBe(0);
    expect(results[5].allowed).toBe(false);
    expect(results[5].retryAfterSeconds).toBe(45 * 60);
  });

  it("tracks clients independently", async () => {
    const store = memoryStore();
    const now = Date.now();
    for (let i = 0; i < 5; i += 1) await consumeRateLimit(store, RATE_LIMITS.contact, "198.51.100.1", SECRET, now);
    const other = await consumeRateLimit(store, RATE_LIMITS.contact, "198.51.100.2", SECRET, now);
    expect(other.allowed).toBe(true);
  });

  it("resets in the next window", async () => {
    const store = memoryStore();
    const start = Date.UTC(2026, 11, 8, 10, 0, 30);
    for (let i = 0; i < 60; i += 1) await consumeRateLimit(store, RATE_LIMITS.analytics, "ip", SECRET, start);
    expect((await consumeRateLimit(store, RATE_LIMITS.analytics, "ip", SECRET, start)).allowed).toBe(false);
    expect((await consumeRateLimit(store, RATE_LIMITS.analytics, "ip", SECRET, start + 60_000)).allowed).toBe(true);
  });

  it("returns a retry-after of at least one second", async () => {
    const store = memoryStore();
    const now = Date.UTC(2026, 11, 8, 10, 0, 59, 900);
    for (let i = 0; i < 61; i += 1) await consumeRateLimit(store, RATE_LIMITS.analytics, "ip", SECRET, now);
    const blocked = await consumeRateLimit(store, RATE_LIMITS.analytics, "ip", SECRET, now);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it("propagates store failures to the caller", async () => {
    const failing: RateLimitStore = { increment: () => Promise.reject(new Error("db down")) };
    await expect(consumeRateLimit(failing, RATE_LIMITS.contact, "ip", SECRET)).rejects.toThrow("db down");
  });
});
