"use client";

import { Button } from "@/components/ui/Button";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <div className="card pad-card flex w-full max-w-md flex-col items-start gap-4 rounded-card">
        <h1 className="font-display text-2xl font-semibold text-ink">The dashboard didn&apos;t load</h1>
        <p className="text-muted">Something went wrong while rendering this page. Try loading it again.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
