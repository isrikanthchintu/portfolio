"use client";

import { CircleAlert, Phone, Reply, Trash2, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/format";
import { deleteContact, updateContactStatus } from "@/services/adminService";
import { CONTACT_STATUS_LABELS, CONTACT_STATUSES, type ContactRequest, type ContactStatus } from "@/types/admin";
import { SegmentedControl } from "./SegmentedControl";
import { StatusBadge } from "./StatusBadge";

interface ContactDetailDialogProps {
  contact: ContactRequest | null;
  onClose: () => void;
  onStatusChanged: (id: string, status: ContactStatus, updatedAt: string) => void;
  onDeleted: (id: string) => void;
}

const STATUS_OPTIONS = CONTACT_STATUSES.map((value) => ({ value, label: CONTACT_STATUS_LABELS[value] }));

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

export function ContactDetailDialog({ contact, onClose, onStatusChanged, onDeleted }: ContactDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState<"status" | "delete" | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (contact && !dialog.open) dialog.showModal();
    if (!contact && dialog.open) dialog.close();
  }, [contact]);

  function close() {
    setConfirmingDelete(false);
    setError("");
    onClose();
  }

  async function changeStatus(status: ContactStatus) {
    if (!contact || busy || status === contact.status) return;
    setBusy("status");
    setError("");
    const result = await updateContactStatus(contact.id, status);
    setBusy(null);
    if (result.ok) onStatusChanged(contact.id, result.contact.status, result.contact.updated_at);
    else setError(result.message);
  }

  async function remove() {
    if (!contact || busy) return;
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    setBusy("delete");
    setError("");
    const result = await deleteContact(contact.id);
    setBusy(null);
    if (result.ok || result.status === 404) {
      setConfirmingDelete(false);
      onDeleted(contact.id);
    } else {
      setError(result.message);
    }
  }

  const replySubject = contact ? `Re: ${contact.subject ?? "Your message on my portfolio"}` : "";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="contact-detail-heading"
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className="drawer max-w-drawer-wide"
    >
      {contact ? (
        <div className="flex h-full flex-col">
          <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <p className="eyebrow">Enquiry</p>
              <h2 id="contact-detail-heading" className="mt-1 truncate font-display text-xl font-semibold tracking-tight">
                {contact.name}
              </h2>
              <p className="mt-1 text-sm text-muted">{formatDateTime(contact.created_at)}</p>
            </div>
            <Button variant="subtle" size="icon" onClick={close}>
              <X aria-hidden="true" className="size-5" />
              <span className="sr-only">Close details</span>
            </Button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
            {error ? <Alert className="mb-5">{error}</Alert> : null}

            <dl className="flex flex-col gap-4">
              <DetailRow label="Status">
                <StatusBadge status={contact.status} />
              </DetailRow>
              <DetailRow label="Email">
                <a href={`mailto:${contact.email}`} className="underline decoration-rule decoration-2 underline-offset-4 hover:decoration-accent">
                  {contact.email}
                </a>
              </DetailRow>
              {contact.phone ? (
                <DetailRow label="Phone">
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                    className="tnum underline decoration-rule decoration-2 underline-offset-4 hover:decoration-accent"
                  >
                    {contact.phone}
                  </a>
                </DetailRow>
              ) : null}
              <DetailRow label="Subject">{contact.subject ?? <span className="text-muted">No subject</span>}</DetailRow>
              <DetailRow label="Notification">
                {contact.email_status === "failed" ? (
                  <span className="inline-flex items-center gap-1.5 text-danger">
                    <CircleAlert aria-hidden="true" className="size-4" />
                    Email notification failed
                  </span>
                ) : contact.email_status === "sent" ? (
                  "Email sent"
                ) : (
                  "Pending"
                )}
              </DetailRow>
            </dl>

            <div className="mt-6">
              <h3 className="text-sm text-muted">Message</h3>
              <p className="mt-2 whitespace-pre-wrap break-words rounded-inset border border-rule bg-surface p-4 leading-relaxed">
                {contact.message ?? <span className="italic text-muted">No message was included.</span>}
              </p>
            </div>

            <div className="mt-6">
              <h3 className="mb-2 text-sm text-muted">Update status</h3>
              <SegmentedControl label="Status" options={STATUS_OPTIONS} value={contact.status} onChange={changeStatus} />
              <p aria-live="polite" className="mt-2 text-xs text-muted">
                {busy === "status" ? "Saving…" : ""}
              </p>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-rule px-5 py-4 sm:px-6">
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`mailto:${contact.email}?subject=${encodeURIComponent(replySubject)}`} size="sm">
                <Reply aria-hidden="true" className="size-4" />
                Reply
              </ButtonLink>
              {contact.phone ? (
                <ButtonLink href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} variant="secondary" size="sm">
                  <Phone aria-hidden="true" className="size-4" />
                  Call
                </ButtonLink>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              {confirmingDelete ? (
                <Button variant="ghost" size="sm" onClick={() => setConfirmingDelete(false)} disabled={busy === "delete"}>
                  Cancel
                </Button>
              ) : null}
              <Button variant="danger" size="sm" onClick={remove} disabled={busy !== null}>
                <Trash2 aria-hidden="true" className="size-4" />
                {busy === "delete" ? "Deleting…" : confirmingDelete ? "Confirm delete" : "Delete"}
              </Button>
            </div>
          </footer>
        </div>
      ) : null}
    </dialog>
  );
}
