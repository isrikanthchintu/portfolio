import { createHash } from "node:crypto";
import type { ContactInput } from "@/lib/contact/validation";

export const MIN_FORM_FILL_MS = 3000;
export const DUPLICATE_WINDOW_MINUTES = 10;

export type SubmissionVerdict = "ok" | "bot" | "too-fast";

export function assessSubmission(raw: unknown, minFillMs: number = MIN_FORM_FILL_MS): SubmissionVerdict {
  const body = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const honeypot = body.website;

  if (typeof honeypot === "string" && honeypot.trim() !== "") return "bot";
  if (honeypot !== undefined && typeof honeypot !== "string") return "bot";

  const elapsed = body.elapsedMs;
  if (typeof elapsed !== "number" || !Number.isFinite(elapsed) || elapsed < 0) return "bot";
  if (elapsed < minFillMs) return "too-fast";

  return "ok";
}

function normalizeForHash(value: string | null): string {
  return (value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function contactContentHash(input: ContactInput): string {
  const parts = [input.email, input.name, input.phone, input.subject, input.message].map(normalizeForHash);
  return createHash("sha256").update(parts.join("\n")).digest("hex");
}
