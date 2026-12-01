export interface SocialLink {
  label: string;
  href: string;
  /** Short name used to pick an icon. */
  kind: "linkedin" | "github" | "website" | "other";
}

export interface PersonalInfo {
  name: string;
  shortName: string;
  title: string;
  headline: string;
  summary: string;
  location: string;
  email: string;
  /** Optional. Shown in the contact section only; remove to hide it. */
  phone?: { display: string; href: string };
  /** Optional. Put the file in public/ and set src like "/profile.jpg"; initials show until then. */
  photo?: { src: string; alt: string; width: number; height: number };
  yearsOfExperience: string;
  resumePath: string;
  resumeFileName: string;
  socials: SocialLink[];
}

export interface NavItem {
  id: string;
  label: string;
}

export interface SkillGroup {
  name: string;
  skills: string[];
}

export interface ExperienceEntry {
  company: string;
  role: string;
  location: string;
  start: string;
  end: string;
  /** ISO-like dates for the <time> element. */
  startDate: string;
  endDate?: string;
  summary: string;
  highlights: string[];
  technologies: string[];
}

export interface ProjectLink {
  label: string;
  href: string;
  kind: "repo" | "live";
}

export interface Project {
  slug: string;
  name: string;
  domain: string;
  summary: string;
  problem: string;
  contributions: string[];
  technologies: string[];
  links: ProjectLink[];
  image?: { src: string; alt: string; width: number; height: number };
}

export interface Education {
  degree: string;
  institution: string;
  year: string;
}

export interface Certification {
  name: string;
  issuer: string;
}

export interface AboutContent {
  paragraphs: string[];
  strengths: { title: string; body: string }[];
}
