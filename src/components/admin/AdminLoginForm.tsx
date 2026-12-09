"use client";

import { CircleAlert, LoaderCircle, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/FormField";
import { signIn } from "@/services/adminService";
import { setAnalyticsOptOut } from "@/services/analyticsService";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    setError("");
    const result = await signIn(email.trim(), password);

    if (result.ok) {
      setAnalyticsOptOut(true);
      router.replace("/admin");
      router.refresh();
      return;
    }

    setSubmitting(false);
    setPassword("");
    setError(result.message);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="card flex w-full flex-col gap-5 rounded-3xl p-6 sm:p-8" aria-busy={submitting}>
      <div className="flex flex-col items-start gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-accent text-accent-ink">
          <LockKeyhole aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">Admin sign in</h1>
          <p className="mt-1 text-sm text-muted">Private dashboard for portfolio analytics and enquiries.</p>
        </div>
      </div>

      {error ? (
        <p role="alert" className="flex items-start gap-2 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-danger" />
          {error}
        </p>
      ) : null}

      <TextField
        id="admin-email"
        name="email"
        type="email"
        label="Email"
        required
        autoComplete="username"
        inputMode="email"
        spellCheck={false}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={submitting}
      />
      <TextField
        id="admin-password"
        name="password"
        type="password"
        label="Password"
        required
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        disabled={submitting}
      />

      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
