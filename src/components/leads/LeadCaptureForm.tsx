"use client";

import { CircleAlert, CircleCheck, LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { HoneypotField } from "@/components/ui/HoneypotField";
import { useLeadCapture } from "@/hooks/useLeadCapture";
import { LEAD_LIMITS, type LeadIntent, type LeadSource } from "@/lib/leads/validation";
import { cn } from "@/lib/utils";

interface LeadCaptureFormProps {
  id: string;
  intent: LeadIntent;
  source: LeadSource;
  submitLabel: string;
  showNote?: boolean;
  className?: string;
}

export function LeadCaptureForm({ id, intent, source, submitLabel, showNote = false, className }: LeadCaptureFormProps) {
  const { contact, note, errors, status, feedback, honeypot, setHoneypot, updateContact, updateNote, handleSubmit, reset } =
    useLeadCapture({ intent, source, fieldId: `${id}-contact` });
  const submitting = status === "submitting";

  if (status === "success") {
    return (
      <div role="status" aria-live="polite" className={cn("flex flex-wrap items-center gap-3 text-sm text-ink", className)}>
        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-accent" />
        <span className="flex-1">{feedback}</span>
        <Button variant="ghost" size="sm" onClick={reset}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={handleSubmit} noValidate aria-busy={submitting} className={cn("relative flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <TextField
          id={`${id}-contact`}
          name="contact"
          label="Email or LinkedIn URL"
          required
          autoComplete="email"
          spellCheck={false}
          placeholder="you@company.com or linkedin.com/in/you"
          maxLength={LEAD_LIMITS.contact.max}
          value={contact}
          error={errors.contact}
          onChange={(event) => updateContact(event.target.value)}
          disabled={submitting}
          fieldClassName="flex-1"
        />
        <Button type="submit" disabled={submitting} className="max-sm:w-full sm:mt-7">
          {submitting ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Send aria-hidden="true" className="size-4" />
          )}
          {submitting ? "Sending…" : submitLabel}
        </Button>
      </div>

      {showNote ? (
        <TextAreaField
          id={`${id}-contact-note`}
          name="note"
          label="Note"
          rows={3}
          maxLength={LEAD_LIMITS.note.max}
          hint={`${note.length} / ${LEAD_LIMITS.note.max} characters`}
          value={note}
          error={errors.note}
          onChange={(event) => updateNote(event.target.value)}
          disabled={submitting}
          className="min-h-24"
        />
      ) : null}

      {status === "error" && feedback ? (
        <p role="alert" className="flex items-start gap-2 text-sm text-danger">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {feedback}
        </p>
      ) : null}

      <HoneypotField id={`${id}-website`} value={honeypot} onChange={setHoneypot} />

      <p className="text-xs text-muted">Only used to reply to you. No newsletters.</p>
      <span role="status" aria-live="polite" className="sr-only">
        {submitting ? "Sending your request" : ""}
      </span>
    </form>
  );
}
