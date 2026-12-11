"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import type { SkillGroup } from "@/types/portfolio";
import { cn } from "@/lib/utils";
import { SkillBadge } from "./SkillBadge";
import { ToggleChip } from "./ToggleChip";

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
          <ToggleChip key={name} pressed={active === name} onClick={() => setActive(name)}>
            {name}
          </ToggleChip>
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
              className={cn("card pad-card-sm rounded-card", visible.length === 1 && "md:col-span-2")}
            >
              <h4 className="eyebrow">{group.name}</h4>
              <ul className="mt-4 flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <SkillBadge key={skill} label={skill} />
                ))}
              </ul>
            </motion.section>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
