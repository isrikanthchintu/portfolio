"use client";

import { useSyncExternalStore } from "react";

export function useTheme(): "light" | "dark" {
  return useSyncExternalStore(
    (notify) => {
      const observer = new MutationObserver(notify);
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      return () => observer.disconnect();
    },
    () => (document.documentElement.classList.contains("light") ? "light" : "dark"),
    () => "dark",
  );
}
