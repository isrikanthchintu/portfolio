"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type Effect = "up" | "left" | "right" | "scale" | "fade";
type Tag = "div" | "header" | "li" | "section" | "article" | "h3";

interface RevealProps {
  children: ReactNode;
  as?: Tag;
  effect?: Effect;
  delay?: number;
  className?: string;
}

const tags = { div: motion.div, header: motion.header, li: motion.li, section: motion.section, article: motion.article, h3: motion.h3 };

const hidden: Record<Effect, { opacity: number; x?: number; y?: number; scale?: number; filter?: string }> = {
  up: { opacity: 0, y: 32 },
  left: { opacity: 0, x: -40 },
  right: { opacity: 0, x: 40 },
  scale: { opacity: 0, scale: 0.94, y: 16 },
  fade: { opacity: 0 },
};

export function Reveal({ children, as = "div", effect = "up", delay = 0, className }: RevealProps) {
  const reduce = useReducedMotion();
  const Component = tags[as];

  return (
    <Component
      className={className}
      initial={reduce ? false : hidden[effect]}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ type: "spring", stiffness: 90, damping: 18, mass: 0.9, delay: delay / 1000 }}
    >
      {children}
    </Component>
  );
}
