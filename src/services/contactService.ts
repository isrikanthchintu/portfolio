import { jsonRequest, requestJson, type ApiResult } from "./apiClient";

export interface ContactSubmission {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  website: string;
  elapsedMs: number;
}

export function submitContactRequest(submission: ContactSubmission): Promise<ApiResult<{ message: string }>> {
  return requestJson<{ message: string }>("/api/contact", jsonRequest("POST", submission));
}
