"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { type LeadFieldErrors, type LeadIntent, type LeadSource, validateLead } from "@/lib/leads/validation";
import { showToast } from "@/lib/toast";
import { submitLead } from "@/services/leadService";
import { getLeadContext, trackEvent } from "@/services/trackingService";

export type LeadCaptureStatus = "idle" | "submitting" | "success" | "error";

export function useLeadCapture({ intent, source, fieldId }: { intent: LeadIntent; source: LeadSource; fieldId: string }) {
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<LeadFieldErrors>({});
  const [status, setStatus] = useState<LeadCaptureStatus>("idle");
  const [feedback, setFeedback] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const startedAtRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const updateContact = useCallback((value: string) => {
    setContact(value);
    setErrors((current) => (current.contact ? { ...current, contact: undefined } : current));
  }, []);

  const updateNote = useCallback((value: string) => {
    setNote(value);
    setErrors((current) => (current.note ? { ...current, note: undefined } : current));
  }, []);

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (inFlightRef.current) return;

      const result = validateLead({ contact, note, intent, source });
      if (!result.ok) {
        setErrors(result.errors);
        setStatus("error");
        setFeedback("");
        document.getElementById(result.errors.contact ? fieldId : `${fieldId}-note`)?.focus();
        return;
      }

      inFlightRef.current = true;
      setErrors({});
      setStatus("submitting");
      setFeedback("");

      const response = await submitLead({
        contact: result.data.contact.value,
        note: result.data.note ?? "",
        intent,
        source,
        ...getLeadContext(),
        path: window.location.pathname,
        website: honeypot,
        elapsedMs: Date.now() - (startedAtRef.current ?? Date.now()),
      });

      inFlightRef.current = false;

      if (response.ok) {
        setStatus("success");
        setFeedback(response.message);
        setContact("");
        setNote("");
        trackEvent("lead_submit", { intent, source, contactType: result.data.contact.type });
        showToast({ tone: "success", title: "Request sent", message: response.message });
        return;
      }

      setStatus("error");
      setFeedback(response.message);
      showToast({ tone: "error", title: "Request not sent", message: response.message });
    },
    [contact, note, intent, source, honeypot, fieldId],
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setFeedback("");
    setErrors({});
    startedAtRef.current = Date.now();
  }, []);

  return {
    contact,
    note,
    errors,
    status,
    feedback,
    honeypot,
    setHoneypot,
    updateContact,
    updateNote,
    handleSubmit,
    reset,
  };
}
