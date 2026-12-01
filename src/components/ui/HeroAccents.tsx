"use client";

import { ChevronDown } from "lucide-react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect } from "react";
import { ScrambleText } from "./ScrambleText";

export function AvailabilityPill() {
  return (
    <span className="glass inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.14em] text-ink">
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-70" />
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      <ScrambleText text="Open to opportunities" />
    </span>
  );
}

export function PointerGlow() {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(60), { stiffness: 60, damping: 20 });
  const y = useSpring(useMotionValue(30), { stiffness: 60, damping: 20 });
  const bg = useMotionTemplate`radial-gradient(520px circle at ${x}% ${y}%, rgb(var(--accent-rgb) / 0.09), transparent 70%)`;

  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      x.set((e.clientX / window.innerWidth) * 100);
      y.set((e.clientY / window.innerHeight) * 100);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduce, x, y]);

  return <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: bg }} />;
}

export function OrbFallback() {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-md">
      {[1, 0.7, 0.45].map((s, i) => (
        <motion.div
          key={s}
          className="absolute inset-0 rounded-full border border-accent/25"
          style={{ scale: s }}
          animate={{ rotate: i % 2 ? -360 : 360 }}
          transition={{ duration: 50 + i * 25, ease: "linear", repeat: Infinity }}
        >
          <span className="absolute left-1/2 top-0 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
        </motion.div>
      ))}
      <div className="absolute inset-[34%] rounded-full bg-accent/10 blur-xl" />
    </div>
  );
}

export function ScrollCue() {
  return (
    <a
      href="#projects"
      className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted transition-colors hover:text-ink md:flex"
    >
      Scroll
      <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}>
        <ChevronDown aria-hidden="true" className="size-4" />
      </motion.span>
    </a>
  );
}
