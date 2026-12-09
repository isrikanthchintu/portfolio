import type { ApiErrorBody, ApiErrorCode } from "@/types/api";

export class PayloadError extends Error {
  constructor(
    readonly status: 400 | 413 | 415,
    message: string,
  ) {
    super(message);
  }
}

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonOk<T extends object>(body: T, init: ResponseInit = {}): Response {
  return Response.json({ ok: true, ...body }, { ...init, headers: { ...NO_STORE, ...init.headers } });
}

export function jsonError(
  status: number,
  code: ApiErrorCode,
  message: string,
  extra: Omit<ApiErrorBody["error"], "code" | "message"> = {},
  headers: HeadersInit = {},
): Response {
  const body: ApiErrorBody = { ok: false, error: { code, message, ...extra } };
  return Response.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

export function getRequestHost(request: Request): string | null {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host");
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  const host = getRequestHost(request);
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<unknown> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new PayloadError(415, "Requests must be sent as JSON.");
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new PayloadError(413, "The request is too large.");
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    throw new PayloadError(413, "The request is too large.");
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new PayloadError(400, "The request body is not valid JSON.");
  }
}

export function payloadErrorResponse(error: PayloadError): Response {
  const code: ApiErrorCode = error.status === 413 ? "payload_too_large" : error.status === 415 ? "unsupported_media_type" : "invalid_json";
  return jsonError(error.status, code, error.message);
}
