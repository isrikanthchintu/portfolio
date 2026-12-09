import type {
  AdminSession,
  AnalyticsRange,
  AnalyticsSummary,
  ContactFilters,
  ContactListResult,
  ContactStatus,
} from "@/types/admin";
import { type ApiResult, jsonRequest, requestJson } from "./apiClient";

export const ADMIN_LOGIN_PATH = "/admin/login";

export function goToAdminLogin(): void {
  window.location.replace(ADMIN_LOGIN_PATH);
}

function redirectToLoginOnExpiry<T extends object>(result: ApiResult<T>): ApiResult<T> {
  if (!result.ok && result.status === 401 && typeof window !== "undefined") goToAdminLogin();
  return result;
}

function filterParams(filters: ContactFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.status) params.set("status", filters.status);
  return params;
}

export function signIn(email: string, password: string) {
  return requestJson<{ session: AdminSession }>("/api/admin/session", jsonRequest("POST", { email, password }));
}

export function signOut() {
  return requestJson<object>("/api/admin/session", jsonRequest("DELETE"));
}

export async function fetchSession(signal?: AbortSignal) {
  return redirectToLoginOnExpiry(await requestJson<{ session: AdminSession }>("/api/admin/session", { signal }));
}

export async function fetchAnalytics(days: AnalyticsRange, signal?: AbortSignal) {
  return redirectToLoginOnExpiry(
    await requestJson<{ summary: AnalyticsSummary }>(`/api/admin/analytics?days=${days}`, { signal }),
  );
}

export async function fetchContacts(filters: ContactFilters, page: number, pageSize: number, signal?: AbortSignal) {
  const params = filterParams(filters);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  return redirectToLoginOnExpiry(
    await requestJson<{ result: ContactListResult }>(`/api/admin/contacts?${params.toString()}`, { signal }),
  );
}

export async function updateContactStatus(id: string, status: ContactStatus) {
  return redirectToLoginOnExpiry(
    await requestJson<{ contact: { id: string; status: ContactStatus; updated_at: string } }>(
      `/api/admin/contacts/${encodeURIComponent(id)}`,
      jsonRequest("PATCH", { status }),
    ),
  );
}

export async function deleteContact(id: string) {
  return redirectToLoginOnExpiry(
    await requestJson<{ id: string }>(`/api/admin/contacts/${encodeURIComponent(id)}`, jsonRequest("DELETE")),
  );
}

export function contactsExportUrl(filters: ContactFilters): string {
  const query = filterParams(filters).toString();
  return `/api/admin/contacts/export${query ? `?${query}` : ""}`;
}
