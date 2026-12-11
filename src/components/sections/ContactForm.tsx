"use client";

import { CircleCheck, LoaderCircle, Send } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextAreaField, TextField } from "@/components/ui/FormField";
import { HoneypotField } from "@/components/ui/HoneypotField";
import { CONTACT_LIMITS } from "@/lib/contact/validation";
import { contactFieldId, useContactForm } from "@/hooks/useContactForm";

const PHONE_INPUT_PATTERN = String.raw`\+?[0-9\s\(\)\.\-]{7,32}`;
const subscribeNoop = () => () => {};
const isClient = () => true;
const isServer = () => false;

export function ContactForm() {
  const {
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
  } = useContactForm();
  const submitting = status === "submitting";
  const hydrated = useSyncExternalStore(subscribeNoop, isClient, isServer);

  if (status === "success") {
    return (
      <div className="card pad-card flex flex-col items-start gap-4 rounded-card" role="status" aria-live="polite">
        <span className="grid size-12 place-items-center rounded-full bg-success/10 text-success">
          <CircleCheck aria-hidden="true" className="size-6" />
        </span>
        <h3 className="font-display text-2xl font-semibold tracking-tight text-ink">Message sent</h3>
        <p className="text-muted">{feedback}</p>
        <Button variant="secondary" onClick={reset}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      noValidate={hydrated}
      aria-labelledby="contact-form-heading"
      aria-busy={submitting}
      className="card pad-card relative flex flex-col gap-5 rounded-card"
    >
      <div>
        <h3 id="contact-form-heading" className="font-display text-2xl font-semibold tracking-tight text-ink">
          Send a message
        </h3>
        <p className="mt-1 text-sm text-muted">
          Fields marked <span className="text-accent">*</span> are required.
        </p>
      </div>

      {showErrorBanner ? <Alert>{feedback}</Alert> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={contactFieldId("name")}
          name="name"
          label="Full name"
          required
          autoComplete="name"
          minLength={CONTACT_LIMITS.name.min}
          maxLength={CONTACT_LIMITS.name.max}
          value={values.name}
          error={errors.name}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={submitting}
        />
        <TextField
          id={contactFieldId("email")}
          name="email"
          type="email"
          label="Email address"
          required
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          maxLength={CONTACT_LIMITS.email.max}
          value={values.email}
          error={errors.email}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={submitting}
        />
        <TextField
          id={contactFieldId("phone")}
          name="phone"
          type="tel"
          label="Phone number"
          autoComplete="tel"
          inputMode="tel"
          pattern={PHONE_INPUT_PATTERN}
          maxLength={CONTACT_LIMITS.phone.max}
          value={values.phone}
          error={errors.phone}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={submitting}
        />
        <TextField
          id={contactFieldId("subject")}
          name="subject"
          label="Subject"
          maxLength={CONTACT_LIMITS.subject.max}
          value={values.subject}
          error={errors.subject}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={submitting}
        />
      </div>

      <TextAreaField
        id={contactFieldId("message")}
        name="message"
        label="Message"
        rows={6}
        minLength={CONTACT_LIMITS.message.min}
        maxLength={CONTACT_LIMITS.message.max}
        hint={`${values.message.length.toLocaleString("en-IN")} / ${CONTACT_LIMITS.message.max.toLocaleString("en-IN")} characters`}
        value={values.message}
        error={errors.message}
        onChange={handleChange}
        onBlur={handleBlur}
        disabled={submitting}
      />

      <HoneypotField id="contact-website" value={honeypot} onChange={setHoneypot} />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={submitting} data-cursor="Let's talk" className="max-sm:w-full">
          {submitting ? (
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Send aria-hidden="true" className="size-4" />
          )}
          {submitting ? "Sending…" : "Let's talk"}
        </Button>
        <p className="text-xs text-muted">Your details are only used to reply to you.</p>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {submitting ? "Sending your message" : ""}
      </span>
    </form>
  );
}
