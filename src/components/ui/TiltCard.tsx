"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  cursorLabel?: string;
  onActivate?: () => void;
  "aria-labelledby"?: string;
}

export function TiltCard({ children, className, cursorLabel, onActivate, ...rest }: TiltCardProps) {
  const reduce = useReducedMotion();
  const rx = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const mx = useMotionValue(-300);
  const my = useMotionValue(-300);
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${mx}px ${my}px, rgb(var(--accent-rgb) / 0.1), transparent 70%)`;

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    mx.set(px);
    my.set(py);
    if (reduce) return;
    ry.set((px / r.width - 0.5) * 4);
    rx.set(-(py / r.height - 0.5) * 4);
  };
  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    mx.set(-300);
    my.set(-300);
  };
  const onClick = (e: MouseEvent<HTMLElement>) => {
    if (!onActivate) return;
    if ((e.target as Element).closest("a, button")) return;
    if (!window.getSelection()?.isCollapsed) return;
    onActivate();
  };

  return (
    <motion.article
      {...rest}
      data-cursor={cursorLabel}
      onClick={onClick}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1400 }}
      whileHover={reduce ? undefined : { y: -4 }}
      transition={{ type: "spring", stiffness: 200, damping: 20 }}
      className={cn("group/card card relative overflow-hidden transition-colors duration-300 hover:border-accent/40", className)}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit]"
        style={{ background: spotlight }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-gradient-to-r from-transparent via-accent to-transparent transition-transform duration-700 ease-out group-hover/card:scale-x-100"
      />
      <div className="relative h-full">{children}</div>
    </motion.article>
  );
}
