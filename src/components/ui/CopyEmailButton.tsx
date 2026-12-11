"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { trackEvent } from "@/services/trackingService";
import { Button } from "./Button";

export function CopyEmailButton({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
      trackEvent("contact_copy", { channel: "email", method: "copy" });
    } catch {
      setStatus("failed");
    }
    window.setTimeout(() => setStatus("idle"), 2500);
  }

  return (
    <>
      <Button onClick={copy}>
        {status === "copied" ? (
          <Check aria-hidden="true" className="size-4" />
        ) : (
          <Copy aria-hidden="true" className="size-4" />
        )}
        {status === "copied" ? "Email copied" : "Copy email"}
      </Button>
      <span role="status" className="sr-only">
        {status === "copied" ? "Email address copied to clipboard" : ""}
        {status === "failed" ? `Couldn't copy. The address is ${email}` : ""}
      </span>
    </>
  );
}
