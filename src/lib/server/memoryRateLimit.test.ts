import { describe, expect, it } from "vitest";
import { createMemoryRateLimitStore } from "./memoryRateLimit";
import { consumeRateLimit, RATE_LIMITS } from "./rateLimit";

const SECRET = "test-secret-that-is-at-least-32-characters";

describe("createMemoryRateLimitStore", () => {
  it("blocks after the limit and resets in the next window", async () => {
    const store = createMemoryRateLimitStore();
    const start = Date.UTC(2026, 11, 10, 9, 0, 0);
    for (let i = 0; i < RATE_LIMITS.track.limit; i += 1) {
      expect((await consumeRateLimit(store, RATE_LIMITS.track, "ip", SECRET, start)).allowed).toBe(true);
    }
    expect((await consumeRateLimit(store, RATE_LIMITS.track, "ip", SECRET, start)).allowed).toBe(false);
    expect((await consumeRateLimit(store, RATE_LIMITS.track, "ip", SECRET, start + 60_000)).allowed).toBe(true);
  });

  it("never grows beyond its key budget", async () => {
    const store = createMemoryRateLimitStore(3);
    const now = Date.UTC(2026, 11, 10, 9, 0, 0);
    for (let i = 0; i < 10; i += 1) await consumeRateLimit(store, RATE_LIMITS.track, `ip-${i}`, SECRET, now);
    expect(store.size()).toBeLessThanOrEqual(3);
  });
});
