"use client";

import { ChevronLeft, ChevronRight, CircleAlert, Download, LoaderCircle, RotateCw, Search } from "lucide-react";
import { type ChangeEvent, useCallback, useMemo, useState } from "react";
import { useAdminResource } from "@/hooks/useAdminResource";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatCount, formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { contactsExportUrl, fetchContacts, goToAdminLogin } from "@/services/adminService";
import {
  CONTACT_STATUS_LABELS,
  CONTACT_STATUSES,
  type ContactFilters,
  type ContactListResult,
  type ContactRequest,
  type ContactStatus,
} from "@/types/admin";
import { EmptyState, ErrorState, LoadingState } from "./AsyncStates";
import { ContactDetailDialog } from "./ContactDetailDialog";
import { SegmentedControl } from "./SegmentedControl";
import { StatusBadge } from "./StatusBadge";

const PAGE_SIZE = 20;
const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All" },
  ...CONTACT_STATUSES.map((value) => ({ value, label: CONTACT_STATUS_LABELS[value] })),
] as const;

type StatusFilter = ContactStatus | "all";

const selectResult = (response: { result: ContactListResult }) => response.result;

function preview(contact: ContactRequest): string {
  return contact.subject ?? contact.message?.replace(/\s+/g, " ").slice(0, 120) ?? "No subject or message";
}

export function ContactsManager() {
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [pagination, setPagination] = useState({ page: 1, filterKey: "|all" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const search = useDebouncedValue(searchInput, 300);

  const filters = useMemo<ContactFilters>(
    () => ({ search, status: statusFilter === "all" ? null : statusFilter }),
    [search, statusFilter],
  );
  const filterKey = `${search}|${statusFilter}`;
  const page = pagination.filterKey === filterKey ? pagination.page : 1;
  const setPage = useCallback((next: number) => setPagination({ page: next, filterKey }), [filterKey]);

  const load = useCallback(
    (signal: AbortSignal) => fetchContacts(filters, page, PAGE_SIZE, signal),
    [filters, page],
  );
  const { data, error, loading, reload, setData } = useAdminResource(load, selectResult);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const selected = data?.rows.find((row) => row.id === selectedId) ?? null;
  const firstShown = data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0;
  const lastShown = data ? Math.min(data.page * data.pageSize, data.total) : 0;

  function handleSearch(event: ChangeEvent<HTMLInputElement>) {
    setSearchInput(event.target.value);
  }

  function handleStatusFilter(value: StatusFilter) {
    setStatusFilter(value);
  }

  const handleStatusChanged = useCallback(
    (id: string, status: ContactStatus, updatedAt: string) => {
      setData((current) =>
        current
          ? { ...current, rows: current.rows.map((row) => (row.id === id ? { ...row, status, updated_at: updatedAt } : row)) }
          : current,
      );
    },
    [setData],
  );

  const handleDeleted = useCallback(
    (id: string) => {
      setSelectedId(null);
      const remaining = data ? data.rows.filter((row) => row.id !== id).length : 0;
      if (remaining === 0 && page > 1) setPage(page - 1);
      else reload();
    },
    [data, page, reload, setPage],
  );

  async function exportCsv() {
    setExporting(true);
    setExportError("");
    try {
      const response = await fetch(contactsExportUrl(filters), { credentials: "same-origin" });
      if (response.status === 401) {
        goToAdminLogin();
        return;
      }
      if (!response.ok) throw new Error(`Export failed with status ${response.status}`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `contact-requests-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("The export couldn't be downloaded. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">Enquiries</h1>
          <p className="mt-1 text-sm text-muted">
            {data ? `${formatCount(data.total)} ${data.total === 1 ? "request" : "requests"} match your filters` : "Messages sent through the contact form"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            className="inline-flex size-11 items-center justify-center rounded-full border border-rule text-ink transition-colors hover:border-accent hover:text-accent disabled:opacity-60"
          >
            <RotateCw aria-hidden="true" className={cn("size-4", loading && "animate-spin")} />
            <span className="sr-only">Refresh enquiries</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting || !data || data.total === 0}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
            Export CSV
          </button>
        </div>
      </div>

      {exportError ? (
        <p role="alert" className="flex items-center gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          <CircleAlert aria-hidden="true" className="size-4 text-danger" />
          {exportError}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="relative block w-full md:max-w-sm">
          <span className="sr-only">Search enquiries</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={searchInput}
            onChange={handleSearch}
            placeholder="Search name, email, subject or message"
            maxLength={100}
            className="min-h-11 w-full rounded-full border border-rule bg-surface pl-10 pr-4 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
        </label>
        <div className="overflow-x-auto">
          <SegmentedControl label="Filter by status" options={STATUS_FILTER_OPTIONS} value={statusFilter} onChange={handleStatusFilter} />
        </div>
      </div>

      <div className="card overflow-hidden rounded-3xl">
        {!data && loading ? <LoadingState label="Loading enquiries…" /> : null}
        {!data && error ? <ErrorState message={error.message} onRetry={reload} /> : null}
        {data && error ? (
          <p role="alert" className="border-b border-rule bg-danger/10 px-5 py-3 text-sm">
            Couldn&apos;t refresh: {error.message}
          </p>
        ) : null}

        {data && data.rows.length === 0 ? (
          <EmptyState title={filters.search || filters.status ? "No enquiries match these filters" : "No enquiries yet"}>
            {filters.search || filters.status
              ? "Try a different search term or status."
              : "Messages sent from the contact form on your portfolio will appear here."}
          </EmptyState>
        ) : null}

        {data && data.rows.length > 0 ? (
          <div className={cn("transition-opacity", loading && "opacity-60")} aria-busy={loading}>
            <table className="hidden w-full text-left text-sm md:table">
              <caption className="sr-only">Contact requests</caption>
              <thead className="border-b border-rule text-muted">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">From</th>
                  <th scope="col" className="px-5 py-3 font-medium">Subject</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Received</th>
                  <th scope="col" className="px-5 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((contact) => (
                  <tr key={contact.id} className="border-b border-rule last:border-b-0 hover:bg-ink/[0.03]">
                    <td className="max-w-56 px-5 py-4">
                      <p className="truncate font-medium text-ink">{contact.name}</p>
                      <p className="truncate text-muted">{contact.email}</p>
                    </td>
                    <td className="max-w-md px-5 py-4">
                      <p className="line-clamp-2 text-ink">{preview(contact)}</p>
                      {contact.email_status === "failed" ? (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-danger">
                          <CircleAlert aria-hidden="true" className="size-3.5" />
                          Email notification failed
                        </p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={contact.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-muted">
                      <time dateTime={contact.created_at} title={formatDateTime(contact.created_at)}>
                        {formatRelative(contact.created_at)}
                      </time>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedId(contact.id)}
                        className="inline-flex min-h-9 items-center rounded-full border border-rule px-4 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                      >
                        View<span className="sr-only"> enquiry from {contact.name}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="divide-y divide-rule md:hidden">
              {data.rows.map((contact) => (
                <li key={contact.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(contact.id)}
                    className="flex w-full flex-col gap-2 px-5 py-4 text-left hover:bg-ink/[0.03]"
                  >
                    <span className="flex w-full items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{contact.name}</span>
                        <span className="block truncate text-sm text-muted">{contact.email}</span>
                      </span>
                      <StatusBadge status={contact.status} />
                    </span>
                    <span className="line-clamp-2 text-sm text-ink">{preview(contact)}</span>
                    <span className="text-xs text-muted">{formatDateTime(contact.created_at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {data && data.total > data.pageSize ? (
        <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted">
            Showing <span className="tnum text-ink">{firstShown}</span>–<span className="tnum text-ink">{lastShown}</span> of{" "}
            <span className="tnum text-ink">{formatCount(data.total)}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1 || loading}
              className="inline-flex min-h-10 items-center gap-1 rounded-full border border-rule px-4 transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              Previous
            </button>
            <span className="tnum px-2 text-muted" aria-current="page">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages || loading}
              className="inline-flex min-h-10 items-center gap-1 rounded-full border border-rule px-4 transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
        </nav>
      ) : null}

      <ContactDetailDialog
        contact={selected}
        onClose={() => setSelectedId(null)}
        onStatusChanged={handleStatusChanged}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
