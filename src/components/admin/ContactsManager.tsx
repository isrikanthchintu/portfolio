"use client";

import { ChevronLeft, ChevronRight, CircleAlert, Download, LoaderCircle, RotateCw, Search } from "lucide-react";
import { type ChangeEvent, useCallback, useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { controlStyles } from "@/components/ui/FormField";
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
import { PageHeader } from "./PageHeader";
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
      <PageHeader
        title="Enquiries"
        description={
          data
            ? `${formatCount(data.total)} ${data.total === 1 ? "request" : "requests"} match your filters`
            : "Messages sent through the contact form"
        }
        actions={
          <>
            <Button variant="secondary" size="icon" onClick={reload} disabled={loading}>
              <RotateCw aria-hidden="true" className={cn("size-4", loading && "animate-spin")} />
              <span className="sr-only">Refresh enquiries</span>
            </Button>
            <Button size="sm" onClick={exportCsv} disabled={exporting || !data || data.total === 0}>
              {exporting ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
              Export CSV
            </Button>
          </>
        }
      />

      {exportError ? <Alert>{exportError}</Alert> : null}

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
            className={cn(controlStyles, "min-h-11 rounded-full border-rule pl-10 pr-4 text-sm")}
          />
        </label>
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <SegmentedControl label="Filter by status" options={STATUS_FILTER_OPTIONS} value={statusFilter} onChange={handleStatusFilter} />
        </div>
      </div>

      <div className="card overflow-hidden rounded-card">
        {!data && loading ? <LoadingState label="Loading enquiries…" /> : null}
        {!data && error ? <ErrorState message={error.message} onRetry={reload} /> : null}
        {data && error ? (
          <Alert layout="flush">
            Couldn&apos;t refresh: {error.message}
          </Alert>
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
                  <tr key={contact.id} className="border-b border-rule transition-colors last:border-b-0 hover:bg-ink/5">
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
                      <Button variant="secondary" size="sm" onClick={() => setSelectedId(contact.id)}>
                        View<span className="sr-only"> enquiry from {contact.name}</span>
                      </Button>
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
                    className="flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors hover:bg-ink/5 focus-visible:-outline-offset-2"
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
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1 || loading}
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
              <span className="max-sm:sr-only">Previous</span>
            </Button>
            <span className="tnum px-2 text-muted" aria-current="page">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages || loading}
            >
              <span className="max-sm:sr-only">Next</span>
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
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
