import { projects } from "@/data/portfolio";
import { ProjectCard } from "@/components/ui/ProjectCard";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";

const spans = ["lg:col-span-6", "lg:col-span-3", "lg:col-span-3"];

export function Projects() {
  return (
    <Section id="projects">
      <SectionHeading
        id="projects"
        eyebrow="Projects"
        title="Selected projects"
        intro="Products I worked on at Cognix Software Solutions, and the parts I built."
      />
      <div className="grid gap-5 lg:grid-cols-6">
        {projects.map((project, i) => (
          <Reveal key={project.slug} effect="scale" delay={(i % 2) * 90} className={spans[i] ?? spans[1]}>
            <ProjectCard project={project} wide={i === 0} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
