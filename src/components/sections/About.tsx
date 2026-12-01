import { about, experience, personal } from "@/data/portfolio";
import { ProfilePhoto } from "@/components/ui/ProfilePhoto";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function About() {
  const current = experience[0];
  const facts = [
    { term: "Experience", detail: `${personal.yearsOfExperience} in frontend development` },
    current ? { term: "Currently", detail: `${current.role} at ${current.company}` } : null,
    { term: "Based in", detail: personal.location },
    { term: "Domains", detail: "Finance and AI document processing, retail POS SaaS, AdTech" },
  ].filter((f): f is { term: string; detail: string } => f !== null);

  return (
    <Section id="about">
      <SectionHeading id="about" title="About me" />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
        <Reveal className="max-w-[65ch] space-y-5 text-lg leading-relaxed text-ink">
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </Reveal>
        <Reveal effect="right" delay={120} className="space-y-8">
          <div className="mx-auto w-full max-w-[18rem] pb-3 pr-3 lg:mx-0">
            <ProfilePhoto variant="portrait" />
          </div>
          <dl className="h-fit divide-y divide-rule border-y border-rule text-sm">
            {facts.map((f) => (
              <div key={f.term} className="py-3">
                <dt className="text-xs uppercase tracking-wide text-muted">{f.term}</dt>
                <dd className="mt-0.5 text-ink">{f.detail}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      <Reveal as="h3" className="mt-16 font-display text-xl font-semibold text-ink">
        How I work
      </Reveal>
      <ul className="mt-6 grid gap-8 md:grid-cols-3 md:gap-10">
        {about.strengths.map((s, i) => (
          <Reveal
            as="li"
            key={s.title}
            delay={i * 110}
            className="group border-t-2 border-accent pt-4"
          >
            <p className="font-medium text-ink transition-colors group-hover:text-accent">{s.title}</p>
            <p className="mt-2 text-muted">{s.body}</p>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
