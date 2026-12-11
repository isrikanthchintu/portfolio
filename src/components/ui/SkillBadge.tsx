"use client";

import { motion } from "motion/react";

export function SkillBadge({ label }: { label: string }) {
  return (
    <motion.li
      whileHover={{ y: -2 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className="cursor-default rounded-full border border-rule bg-paper/60 px-3 py-1 text-sm leading-6 text-ink transition-colors duration-200 hover:border-accent hover:text-accent"
    >
      {label}
    </motion.li>
  );
}
