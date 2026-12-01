"use client";

import { motion, useReducedMotion } from "motion/react";

export function SplitText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const words = text.split(" ");

  return (
    <span className={className} aria-label={text}>
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden="true" className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            initial={reduce ? false : { y: "110%", rotate: 4, opacity: 0, filter: "blur(8px)" }}
            animate={{ y: 0, rotate: 0, opacity: 1, filter: "blur(0px)" }}
            transition={{ type: "spring", stiffness: 110, damping: 16, delay: delay + i * 0.09 }}
          >
            {word}
            {i < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}
