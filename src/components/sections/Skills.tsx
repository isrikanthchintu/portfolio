import { skillGroups } from "@/data/portfolio";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SkillBadge } from "@/components/ui/SkillBadge";

export function Skills() {
  return (
    <Section id="skills">
      <SectionHeading
        id="skills"
        title="Technical skills"
        intro="Technologies from my work, grouped by where they fit in a frontend project."
      />
      <div className="divide-y divide-rule border-y border-rule">
        {skillGroups.map((group, i) => (
          <Reveal
            key={group.name}
            delay={Math.min(i, 3) * 70}
            className="grid gap-3 py-6 md:grid-cols-[14rem_1fr] md:gap-8"
          >
            <h3 className="font-display text-lg font-semibold text-ink">{group.name}</h3>
            <ul aria-label={group.name} className="flex flex-wrap gap-2">
              {group.skills.map((skill) => (
                <SkillBadge key={skill} label={skill} />
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
