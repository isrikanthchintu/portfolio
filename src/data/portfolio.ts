/**
 * All portfolio content lives here. Edit this file to update the site;
 * the UI components only render what they find below.
 * Source of truth: Srikanth Porandla's resume (public/resume).
 */
import type {
  AboutContent,
  Certification,
  Education,
  ExperienceEntry,
  NavItem,
  PersonalInfo,
  Project,
  SkillGroup,
} from "@/types/portfolio";

export const personal: PersonalInfo = {
  name: "Srikanth Porandla",
  shortName: "Srikanth",
  title: "React.js Developer",
  headline:
    "I build the screens people do their work in: forms, data tables, dashboards and multi-step workflows.",
  summary:
    "3+ years building responsive, scalable web applications with React, Next.js and TypeScript, delivering frontends for finance and AI document processing, retail POS SaaS, and advertising marketplace products.",
  location: "Hyderabad, Telangana, India",
  email: "srikanth.porandla02@gmail.com",
  phone: { display: "+91 81794 34291", href: "tel:+918179434291" },
  photo: {
    src: "/profile.jpg",
    alt: "Portrait of Srikanth Porandla in a navy shirt against a light grey background",
    width: 1254,
    height: 1254,
  },
  yearsOfExperience: "3+ years",
  resumePath: "/resume/Srikanth-Porandla-Resume.pdf",
  resumeFileName: "Srikanth-Porandla-Resume.pdf",
  // Profiles appear in the hero, contact section, footer and structured data.
  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/srikanth-porandla-358a82201", kind: "linkedin" },
    { label: "GitHub", href: "https://github.com/isrikanthchintu", kind: "github" },
  ],
};

export const navItems: NavItem[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
];

export const about: AboutContent = {
  paragraphs: [
    "I'm a frontend engineer who works mostly in React, Next.js and TypeScript. Since July 2023 I've been at Cognix Software Solutions in Hyderabad, building features for products where the interface is the job: reviewing AI-extracted invoices, running a store's billing and inventory, and booking advertising across locations.",
    "Most of my work sits between the API and the person using the screen. I turn REST responses into clear tables and forms, manage state with Redux Toolkit and React hooks, and make sure loading, validation and error cases are handled rather than left as afterthoughts.",
    "I came to software from a B.Tech in Civil Engineering, and I'm now building on my frontend work with AI integration, through Anthropic's training on the Claude API and the Model Context Protocol.",
  ],
  strengths: [
    {
      title: "Reusable components",
      body: "Dynamic forms, sortable and paginated tables, and multi-step flows built once and shared across modules.",
    },
    {
      title: "API-driven interfaces",
      body: "Axios integrations with explicit loading states, error handling and structured JSON rendered through reusable components.",
    },
    {
      title: "Working across the team",
      body: "Translating wireframes and requirements from designers, backend developers and product stakeholders into production code, in Agile teams.",
    },
  ],
};

export const skillGroups: SkillGroup[] = [
  {
    name: "Frontend",
    skills: ["React.js", "Next.js", "JavaScript (ES6+)", "TypeScript", "HTML5", "CSS3", "SCSS"],
  },
  {
    name: "State management",
    skills: ["Redux", "Redux Toolkit", "React Hooks", "Context API"],
  },
  {
    name: "UI libraries",
    skills: ["Material UI", "Tailwind CSS", "Bootstrap", "PrimeReact", "Chart.js"],
  },
  {
    name: "APIs and integrations",
    skills: ["REST APIs", "Axios", "JSON", "JWT authentication", "Google Maps API", "Razorpay"],
  },
  {
    name: "AI integration",
    skills: ["OpenAI Vision API", "Claude API", "Model Context Protocol (MCP)", "Claude Code"],
  },
  {
    name: "Tools and testing",
    skills: ["React Router", "Webpack", "Babel", "npm", "Git", "Jest", "Mocha", "Chai"],
  },
  {
    name: "DevOps and Agile",
    skills: ["Docker", "AWS EC2", "AWS S3", "GitHub", "GitLab", "Jira", "Confluence", "Agile / Scrum"],
  },
];

export const experience: ExperienceEntry[] = [
  {
    company: "Cognix Software Solutions Private Limited",
    role: "React.js Developer",
    location: "Hyderabad",
    start: "Jul 2023",
    end: "Present",
    startDate: "2023-07",
    summary:
      "Building and maintaining responsive web application features with React.js, Next.js, JavaScript and TypeScript.",
    highlights: [
      "Build reusable, component-based interfaces including dynamic forms, data tables, dashboards and multi-step workflow screens.",
      "Manage application state with Redux, Redux Toolkit, React Hooks and the Context API.",
      "Integrate RESTful APIs with Axios, handling asynchronous operations, loading states and error scenarios.",
      "Work with backend developers, designers and product stakeholders to turn requirements into production-ready code.",
      "Improve maintainability and user experience through reusable code and consistent UI patterns.",
    ],
    technologies: [
      "React.js",
      "Next.js",
      "TypeScript",
      "JavaScript",
      "Redux Toolkit",
      "Context API",
      "Axios",
      "REST APIs",
    ],
  },
];

export const projects: Project[] = [
  {
    slug: "automated-accounting",
    name: "Automated Accounting & Ledger Entry",
    domain: "Finance and AI",
    summary:
      "An AI-assisted accounting tool that reads uploaded invoices and turns them into ledger entries.",
    problem:
      "Entering invoices into ledgers by hand is slow and error-prone. Here, AI extracts the invoice data and people review and correct it before it becomes a ledger entry.",
    contributions: [
      "Built responsive React interfaces for invoice upload, extraction review and ledger-entry workflows.",
      "Built drag-and-drop file upload with progress indicators and document previews.",
      "Created editable forms and dynamic tables with client-side validation and real-time recalculation of line items and totals.",
      "Integrated REST APIs from a FastAPI backend, rendering the structured JSON extraction results through reusable components.",
    ],
    technologies: [
      "React.js",
      "TypeScript",
      "Bootstrap",
      "Axios",
      "REST APIs",
      "FastAPI",
      "OpenAI Vision API",
    ],
    links: [],
  },
  {
    slug: "kuvera-pos",
    name: "Kuvera",
    domain: "Retail POS SaaS",
    summary: "A multi-category point-of-sale SaaS platform for stores and restaurants.",
    problem:
      "Stores need one system for billing at the counter and for managing products, inventory and orders behind it, including restaurant-specific needs like recipes and stock usage.",
    contributions: [
      "Built store-facing POS workflows and back-office modules for products, inventory, orders and customer billing.",
      "Developed restaurant recipe workflows with automated stock deduction, waste tracking and Razorpay payments.",
      "Engineered reusable data tables with sorting and pagination, and multi-step forms.",
      "Built a mobile camera-scanning interface for store staff.",
    ],
    technologies: ["React.js", "TypeScript", "Redux", "Material UI", "Axios", "REST APIs", "Chart.js", "Razorpay"],
    links: [],
  },
  {
    slug: "adzdrive",
    name: "Adzdrive",
    domain: "AdTech marketplace",
    summary: "An advertising marketplace that connects clients with advertising agencies.",
    problem:
      "Clients looking to advertise need to find agencies and placements by location, then follow their bookings through to completion.",
    contributions: [
      "Translated UX wireframes into responsive, interactive Next.js components.",
      "Integrated the Google Maps API for interactive geo-location search.",
      "Developed live booking tracking and PDF export features.",
    ],
    technologies: ["Next.js", "React.js", "TypeScript", "REST APIs", "Google Maps API", "HTML5", "CSS3"],
    links: [],
  },
];

export const education: Education[] = [
  {
    degree: "B.Tech in Civil Engineering",
    institution: "Malla Reddy Engineering College & Management Sciences",
    year: "2022",
  },
];

export const certifications: Certification[] = [
  { name: "Introduction to Model Context Protocol (MCP)", issuer: "Anthropic" },
  { name: "Model Context Protocol: Advanced Topics", issuer: "Anthropic" },
  { name: "Building with the Claude API", issuer: "Anthropic" },
  { name: "Claude Code in Action", issuer: "Anthropic" },
  { name: "Introduction to Agent Skills", issuer: "Anthropic" },
];
