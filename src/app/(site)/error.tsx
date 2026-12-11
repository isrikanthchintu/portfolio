"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="container-page py-28 md:py-40">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">This page didn&apos;t load</h1>
      <p className="mt-3 max-w-lg text-lg text-muted">Something went wrong while rendering it. Try loading it again.</p>
      <Button onClick={reset} className="mt-8">
        <RotateCw aria-hidden="true" className="size-4" />
        Try again
      </Button>
    </section>
  );
}
