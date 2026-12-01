import { Reveal } from "./Reveal";

interface SectionHeadingProps {
  id: string;
  title: string;
  intro?: string;
}

export function SectionHeading({ id, title, intro }: SectionHeadingProps) {
  return (
    <Reveal as="header" className="mb-10 max-w-2xl md:mb-14">
      <h2
        id={`${id}-heading`}
        className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
      >
        {title}
      </h2>
      <span aria-hidden="true" className="mt-3 block h-1 w-12 rounded-full bg-accent" />
      {intro ? <p className="mt-4 text-lg text-muted">{intro}</p> : null}
    </Reveal>
  );
}
