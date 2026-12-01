import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { Skills } from "@/components/sections/Skills";
import { certifications, education, experience, personal, skillGroups } from "@/data/portfolio";
import { siteUrl } from "@/lib/site";

function personJsonLd() {
  const current = experience[0];
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: personal.name,
    jobTitle: personal.title,
    description: personal.summary,
    url: siteUrl,
    email: `mailto:${personal.email}`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Hyderabad",
      addressRegion: "Telangana",
      addressCountry: "IN",
    },
    worksFor: current ? { "@type": "Organization", name: current.company } : undefined,
    alumniOf: education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
    hasCredential: certifications.map((c) => ({
      "@type": "EducationalOccupationalCredential",
      name: c.name,
      recognizedBy: { "@type": "Organization", name: c.issuer },
    })),
    knowsAbout: skillGroups.flatMap((g) => g.skills).slice(0, 20),
    sameAs: personal.socials.map((s) => s.href),
  };
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd()).replace(/</g, "\\u003c") }}
      />
      <Hero />
      <About />
      <Skills />
      <Experience />
      <Projects />
      <Education />
      <Contact />
    </>
  );
}
