"use client";

import { ArrowUpRight, ExternalLink, Lock, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useState } from "react";
import type { Project } from "@/types/portfolio";
import { cn } from "@/lib/utils";
import { BrandIcon } from "./BrandIcon";
import { hasPreview, ProjectPreview } from "./ProjectPreview";
import { SkillBadge } from "./SkillBadge";
import { TiltCard } from "./TiltCard";

export function ProjectCard({ project, wide }: { project: Project; wide: boolean }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <TiltCard
      aria-labelledby={`${project.slug}-title`}
      cursorLabel={open ? "Close" : "View project"}
      onActivate={() => setOpen((v) => !v)}
      className={cn("h-full rounded-3xl p-5 sm:p-7", wide && "lg:p-9")}
    >
      <div className={cn("flex h-full flex-col gap-6", wide && "lg:grid lg:grid-cols-2 lg:gap-10")}>
        <div className="flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full border border-accent/40 bg-accent-soft px-3 py-1 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-accent">
              {project.domain}
            </span>
            <ArrowUpRight
              aria-hidden="true"
              className="size-6 text-muted transition-[transform,color] duration-300 group-hover/card:-translate-y-1 group-hover/card:translate-x-1 group-hover/card:text-accent"
            />
          </div>
          <h3
            id={`${project.slug}-title`}
            className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl"
          >
            {project.name}
          </h3>
          <p className="mt-3 text-muted">{project.summary}</p>

          <ul aria-label={`${project.name} technologies`} className="mt-5 flex flex-wrap gap-2">
            {project.technologies.map((t) => (
              <SkillBadge key={t} label={t} />
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen((v) => !v)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-rule px-4 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <motion.span aria-hidden="true" animate={{ rotate: open ? 45 : 0 }} className="flex">
                <Plus className="size-4" />
              </motion.span>
              {open ? "Hide details" : "What I built"}
            </button>
            {project.links.length > 0 ? (
              project.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink transition-colors hover:text-accent"
                >
                  {link.kind === "repo" ? (
                    <BrandIcon kind="github" className="size-4" />
                  ) : (
                    <ExternalLink aria-hidden="true" className="size-4" />
                  )}
                  {link.label}
                  <span className="sr-only"> for {project.name} (opens in a new tab)</span>
                </a>
              ))
            ) : (
              <span className="inline-flex items-center gap-2 text-xs text-muted">
                <Lock aria-hidden="true" className="size-3.5" />
                Private company product
              </span>
            )}
          </div>

          <AnimatePresence initial={false}>
            {open ? (
              <motion.div
                id={panelId}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 200, damping: 28 }}
                className="overflow-hidden"
              >
                <p className="mt-6 text-sm text-muted">{project.problem}</p>
                <ul className="mt-4 space-y-2.5 text-sm text-ink">
                  {project.contributions.map((c) => (
                    <li key={c.slice(0, 32)} className="flex gap-3">
                      <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                      {c}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {hasPreview(project.slug) ? (

          <div className={cn("mt-auto", wide && "lg:mt-0 lg:self-center")}>

            <ProjectPreview slug={project.slug} />

          </div>

        ) : null}
      </div>
    </TiltCard>
  );
}
