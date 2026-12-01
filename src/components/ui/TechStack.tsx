"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { SkillGroup } from "@/types/portfolio";
import { cn } from "@/lib/utils";

const ALL = "All";

export function TechStack({ groups }: { groups: SkillGroup[] }) {
  const [active, setActive] = useState(ALL);

  const visible = useMemo(
    () => (active === ALL ? groups : groups.filter((g) => g.name === active)),
    [active, groups],
  );

  return (
    <div>
      <div role="group" aria-label="Filter technologies by category" className="flex flex-wrap gap-2">
        {[ALL, ...groups.map((g) => g.name)].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={active === name}
            onClick={() => setActive(name)}
            className={cn(
              "min-h-10 rounded-full border px-4 text-sm transition-colors",
              active === name
                ? "border-accent bg-accent text-accent-ink"
                : "border-rule text-muted hover:border-accent/60 hover:text-ink",
            )}
          >
            {name}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((group) => (
            <motion.section
              key={group.name}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 220, damping: 26 }}
              aria-label={group.name}
              className={cn("card rounded-2xl p-5", visible.length === 1 && "md:col-span-2")}
            >
              <h4 className="text-xs font-medium uppercase tracking-[0.18em] text-accent">{group.name}</h4>
              <ul className="mt-4 flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <motion.li
                    key={skill}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 400, damping: 18 }}
                    className="cursor-default rounded-full border border-rule bg-paper/60 px-3 py-1 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
                  >
                    {skill}
                  </motion.li>
                ))}
              </ul>
            </motion.section>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
