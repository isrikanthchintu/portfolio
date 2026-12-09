import type { ContactFieldErrors } from "@/lib/contact/validation";

export type ApiErrorCode =
  | "invalid_json"
  | "payload_too_large"
  | "unsupported_media_type"
  | "forbidden_origin"
  | "validation_failed"
  | "too_fast"
  | "rate_limited"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "invalid_credentials"
  | "service_unavailable"
  | "server_error";

export interface ApiErrorBody {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
    fields?: ContactFieldErrors;
    retryAfterSeconds?: number;
  };
}
