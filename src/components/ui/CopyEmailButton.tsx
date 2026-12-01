"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyEmailButton({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    window.setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-rule bg-surface px-4 text-[0.95rem] font-medium text-ink transition-colors hover:border-ink"
      >
        {status === "copied" ? (
          <Check aria-hidden="true" className="size-4 text-accent" />
        ) : (
          <Copy aria-hidden="true" className="size-4" />
        )}
        {status === "copied" ? "Email copied" : "Copy email"}
      </button>
      <span role="status" className="sr-only">
        {status === "copied" ? "Email address copied to clipboard" : ""}
        {status === "failed" ? `Couldn't copy. The address is ${email}` : ""}
      </span>
    </>
  );
}
