import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeSingleLine } from "@/lib/contact/validation";
import { type ContactFilters, type ContactRequest, isContactStatus } from "@/types/admin";

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
export const EXPORT_BATCH_SIZE = 1000;
export const EXPORT_MAX_ROWS = 50_000;
const MAX_SEARCH_LENGTH = 100;

export function parseContactFilters(params: URLSearchParams): ContactFilters {
  const status = params.get("status");
  return {
    search: sanitizeSingleLine(params.get("search")).slice(0, MAX_SEARCH_LENGTH),
    status: isContactStatus(status) ? status : null,
  };
}

export function parsePagination(params: URLSearchParams): { page: number; pageSize: number } {
  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const requested = Math.floor(Number(params.get("pageSize")) || DEFAULT_PAGE_SIZE);
  return { page, pageSize: Math.min(MAX_PAGE_SIZE, Math.max(1, requested)) };
}

export async function listContacts(
  supabase: SupabaseClient,
  filters: ContactFilters,
  limit: number,
  offset: number,
): Promise<{ rows: ContactRequest[]; total: number }> {
  const { data, error } = await supabase.rpc("admin_list_contacts", {
    p_search: filters.search || null,
    p_status: filters.status,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw error;

  const result = (data ?? {}) as { rows?: ContactRequest[]; total?: number };
  return { rows: result.rows ?? [], total: Number(result.total ?? 0) };
}

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
