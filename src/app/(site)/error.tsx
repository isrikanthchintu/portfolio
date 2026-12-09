"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-28 sm:px-8">
      <h1 className="font-display text-3xl font-semibold text-ink">This page didn&apos;t load</h1>
      <p className="mt-3 max-w-lg text-muted">Something went wrong while rendering it. Try loading it again.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-11 items-center rounded-md bg-accent px-4 font-medium text-accent-ink"
      >
        Try again
      </button>
    </section>
  );
}
