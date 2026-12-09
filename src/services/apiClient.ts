import type { ContactFieldErrors } from "@/lib/contact/validation";
import type { ApiErrorBody, ApiErrorCode } from "@/types/api";

export interface ApiFailure {
  ok: false;
  status: number;
  code: ApiErrorCode | "network" | "timeout" | "aborted";
  message: string;
  fields?: ContactFieldErrors;
}

export type ApiResult<T> = ({ ok: true } & T) | ApiFailure;

const DEFAULT_TIMEOUT_MS = 15_000;

function isErrorBody(value: unknown): value is ApiErrorBody {
  return (
    !!value &&
    typeof value === "object" &&
    (value as { ok?: unknown }).ok === false &&
    typeof (value as { error?: { message?: unknown } }).error?.message === "string"
  );
}

function fallbackMessage(status: number): string {
  if (status === 429) return "Too many requests. Please wait a while and try again.";
  if (status >= 500) return "The server ran into a problem. Please try again shortly.";
  return "The request could not be completed. Please try again.";
}

export async function requestJson<T extends object>(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<ApiResult<T>> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...rest } = init;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener("abort", forwardAbort, { once: true });

  let response: Response;
  try {
    response = await fetch(url, { ...rest, signal: controller.signal, credentials: "same-origin" });
  } catch {
    if (signal?.aborted) return { ok: false, status: 0, code: "aborted", message: "Request cancelled." };
    if (timedOut) {
      return { ok: false, status: 0, code: "timeout", message: "The request took too long. Check your connection and try again." };
    }
    return { ok: false, status: 0, code: "network", message: "You appear to be offline. Check your connection and try again." };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (response.ok && body && typeof body === "object" && (body as { ok?: unknown }).ok === true) {
    return body as { ok: true } & T;
  }

  if (isErrorBody(body)) {
    return { ok: false, status: response.status, code: body.error.code, message: body.error.message, fields: body.error.fields };
  }

  return { ok: false, status: response.status, code: "server_error", message: fallbackMessage(response.status) };
}

export function jsonRequest(method: string, payload?: unknown): RequestInit {
  return {
    method,
    headers: payload === undefined ? undefined : { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  };
}
