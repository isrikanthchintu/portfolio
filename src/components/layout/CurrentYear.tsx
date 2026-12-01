"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** Shows the visitor's current year; the build year is used during prerendering. */
export function CurrentYear({ buildYear }: { buildYear: number }) {
  const year = useSyncExternalStore(
    noopSubscribe,
    () => new Date().getFullYear(),
    () => buildYear,
  );
  return <>{year}</>;
}
