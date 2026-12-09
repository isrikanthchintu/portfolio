"use client";

import { type ChangeEvent, type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { CONTACT_FIELDS, type ContactField, type ContactFieldErrors, validateContact } from "@/lib/contact/validation";
import { showToast } from "@/lib/toast";
import { submitContactRequest } from "@/services/contactService";

export type ContactFormValues = Record<ContactField, string>;
export type ContactFormStatus = "idle" | "submitting" | "success" | "error";

const EMPTY_VALUES: ContactFormValues = { name: "", email: "", phone: "", subject: "", message: "" };

export function contactFieldId(field: ContactField): string {
  return `contact-${field}`;
}

export function useContactForm() {
  const [values, setValues] = useState<ContactFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<ContactFieldErrors>({});
  const [status, setStatus] = useState<ContactFormStatus>("idle");
  const [feedback, setFeedback] = useState("");
  const [feedbackIsAboutFields, setFeedbackIsAboutFields] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const startedAtRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const focusFirstError = useCallback((fieldErrors: ContactFieldErrors) => {
    const first = CONTACT_FIELDS.find((field) => fieldErrors[field]);
    if (first) document.getElementById(contactFieldId(first))?.focus();
  }, []);

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = event.target.name as ContactField;
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }, []);

  const handleBlur = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const field = event.target.name as ContactField;
      if (!event.target.value.trim()) return;
      const result = validateContact({ ...values, [field]: event.target.value });
      const fieldError = result.ok ? undefined : result.errors[field];
      setErrors((current) => {
        if (current[field] === fieldError) return current;
        const next = { ...current };
        if (fieldError) next[field] = fieldError;
        else delete next[field];
        return next;
      });
    },
    [values],
  );

  const handleSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (inFlightRef.current) return;

      const result = validateContact(values);
      if (!result.ok) {
        setErrors(result.errors);
        setStatus("error");
        setFeedback("Please correct the highlighted fields.");
        setFeedbackIsAboutFields(true);
        focusFirstError(result.errors);
        return;
      }

      inFlightRef.current = true;
      setErrors({});
      setStatus("submitting");
      setFeedback("");

      const response = await submitContactRequest({
        name: result.data.name,
        email: result.data.email,
        phone: result.data.phone ?? "",
        subject: result.data.subject ?? "",
        message: result.data.message ?? "",
        website: honeypot,
        elapsedMs: Date.now() - (startedAtRef.current ?? Date.now()),
      });

      inFlightRef.current = false;

      if (response.ok) {
        setStatus("success");
        setFeedback(response.message);
        setValues(EMPTY_VALUES);
        startedAtRef.current = Date.now();
        showToast({ tone: "success", title: "Message sent", message: response.message });
        return;
      }

      setStatus("error");
      setFeedback(response.message);
      setFeedbackIsAboutFields(Boolean(response.fields));
      if (response.fields) {
        setErrors(response.fields);
        focusFirstError(response.fields);
      } else {
        showToast({ tone: "error", title: "Message not sent", message: response.message });
      }
    },
    [values, honeypot, focusFirstError],
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setFeedback("");
    setErrors({});
    startedAtRef.current = Date.now();
  }, []);

  const showErrorBanner =
    status === "error" && feedback !== "" && (!feedbackIsAboutFields || Object.keys(errors).length > 0);

  return {
    values,
    errors,
    status,
    feedback,
    showErrorBanner,
    honeypot,
    setHoneypot,
    handleChange,
    handleBlur,
    handleSubmit,
    reset,
  };
}
