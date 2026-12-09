"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type FocusEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import {
  dismissToast,
  getServerToasts,
  getToasts,
  subscribeToToasts,
  type ToastItem,
  type ToastTone,
} from "@/lib/toast";

const DISPLAY_MS: Record<ToastTone, number> = { success: 5000, error: 8000 };

export function Toaster() {
  const toasts = useSyncExternalStore(subscribeToToasts, getToasts, getServerToasts);
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-3 top-22 z-50 sm:inset-x-auto sm:right-6 sm:w-96"
    >
      <ol className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.li
              key={toast.id}
              layout={!reduceMotion}
              initial={{ opacity: 0, x: reduceMotion ? 0 : 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: reduceMotion ? 0 : 32, transition: { duration: 0.2 } }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              className="pointer-events-auto"
            >
              <ToastCard toast={toast} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

function ToastCard({ toast }: { toast: ToastItem }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const remainingMsRef = useRef(DISPLAY_MS[toast.tone]);
  const paused = hovered || focused;
  const isError = toast.tone === "error";
  const Icon = isError ? CircleAlert : CircleCheck;

  useEffect(() => {
    if (paused) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(() => dismissToast(toast.id), Math.max(remainingMsRef.current, 0));
    return () => {
      window.clearTimeout(timer);
      remainingMsRef.current -= Date.now() - startedAt;
    };
  }, [paused, toast.id]);

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-atomic="true"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      className={cn(
        "flex items-start gap-3 rounded-2xl border bg-surface p-4 shadow-xl shadow-black/20",
        isError ? "border-danger/40" : "border-rule",
      )}
    >
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full",
          isError ? "bg-danger/10 text-danger" : "bg-accent-soft text-accent",
        )}
      >
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="font-display text-sm font-semibold text-ink">{toast.title}</p>
        <p className="mt-0.5 text-sm text-muted break-words">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={() => dismissToast(toast.id)}
        aria-label="Dismiss notification"
        className="-m-1 grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-accent-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
