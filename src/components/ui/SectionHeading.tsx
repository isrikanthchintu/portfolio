import { cn } from "@/lib/utils";
import { Reveal } from "./Reveal";

interface SectionHeadingProps {
  id: string;
  title: string;
  eyebrow: string;
  intro?: string;
  size?: "default" | "lg";
}

export function SectionHeading({ id, title, eyebrow, intro, size = "default" }: SectionHeadingProps) {
  return (
    <Reveal as="header" className="relative mb-12 max-w-3xl md:mb-16">
      <p className="eyebrow mb-4 flex items-center gap-3">
        <span aria-hidden="true" className="h-px w-8 bg-accent" />
        {eyebrow}
      </p>
      <h2
        id={`${id}-heading`}
        className={cn("font-display font-bold text-ink", size === "lg" ? "text-display-lg" : "text-display")}
      >
        {title}
      </h2>
      {intro ? <p className="mt-5 max-w-xl text-lg text-muted">{intro}</p> : null}
    </Reveal>
  );
}
