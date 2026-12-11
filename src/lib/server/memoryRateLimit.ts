import { randomBytes } from "node:crypto";
import type { RateLimitStore } from "./rateLimit";

const MAX_TRACKED_KEYS = 5000;

export function createMemoryRateLimitStore(maxKeys: number = MAX_TRACKED_KEYS): RateLimitStore & { size: () => number } {
  const hits = new Map<string, { windowStart: number; count: number }>();

  return {
    async increment(key, windowStart) {
      const start = windowStart.getTime();
      const current = hits.get(key);
      const count = current && current.windowStart === start ? current.count + 1 : 1;

      if (!current && hits.size >= maxKeys) {
        for (const [storedKey, entry] of hits) {
          if (entry.windowStart < start) hits.delete(storedKey);
        }
        if (hits.size >= maxKeys) hits.delete(hits.keys().next().value as string);
      }

      hits.set(key, { windowStart: start, count });
      return count;
    },
    size: () => hits.size,
  };
}

export const memoryRateLimitStore = createMemoryRateLimitStore();
export const memoryRateLimitSecret = randomBytes(32).toString("hex");
