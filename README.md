# Srikanth Porandla — Developer Portfolio

Personal portfolio for Srikanth Porandla, React.js developer and frontend engineer in Hyderabad. A single-page site built with Next.js, generated from the content of his resume.

## Features

- Sections: hero, about, skills, experience, projects, education and certifications, contact
- A working invoice line-item editor in the hero (edit a quantity, totals recalculate, invalid input is flagged)
- Light and dark themes, following the system setting until changed, saved per browser with no flash on load
- Sticky header with scroll-aware active section; accessible mobile menu built on the native `<dialog>`
- Resume download, mailto contact and copy-email button
- Contact form saved to Supabase with email notifications through Resend, validation, rate limiting and spam protection
- Privacy-friendly visitor analytics (no cookies, no IP addresses stored)
- Private admin dashboard at `/admin`: visitor trends, devices, top pages, referrers, and enquiry management with search, status updates, delete and CSV export
- SEO: metadata, canonical URL, Open Graph and X cards, generated 1200×630 share image, `sitemap.xml`, `robots.txt`, Schema.org `Person` JSON-LD
- Custom 404 and error pages, back-to-top button, skip link, visible focus styles, reduced-motion support
- Self-hosted fonts (Bricolage Grotesque, IBM Plex Sans) — no runtime requests to Google Fonts

## Tech stack

Next.js 16 (App Router, Cache Components, Route Handlers, Proxy), React 19, TypeScript (strict), Tailwind CSS 4, Lucide React, Supabase (Postgres + Auth) and Resend. Tests use Vitest.

Backend setup, environment variables, API reference and testing: see [docs/BACKEND.md](docs/BACKEND.md).

## Project structure

```text
src/
  app/
    layout.tsx            Fonts, metadata, theme script
    (site)/               Public pages: layout (header/footer, analytics), page (sections + JSON-LD)
    admin/                Private dashboard and login
    api/                  Analytics, contact and admin endpoints
    globals.css           Design tokens (light/dark) and base styles
    not-found.tsx, error.tsx
    opengraph-image.tsx   Generated social share image
    icon.svg, sitemap.ts, robots.ts
    fonts/                Self-hosted variable fonts
  assets/og/              Fonts used by the share image
  components/
    layout/               Header, MobileNavigation, Footer, BackToTop
    sections/             Hero, About, Skills, Experience, Projects, Education, Contact
    ui/                   Button, Section, SectionHeading, SkillBadge, ThemeToggle, LineItemsDemo, ...
  data/portfolio.ts       ALL site content lives here
  lib/                    site URL resolution, utils
  types/portfolio.ts      Content types
public/resume/            Downloadable resume PDF
```

## Run locally

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env.local   # then fill in the values (docs/BACKEND.md)
npm run dev          # http://localhost:3000
```

## Checks and production build

```bash
npm run typecheck    # TypeScript
npm run lint         # ESLint
npm run build        # production build
npm start            # serve the production build
npm test             # unit tests (Vitest)
npm run check        # typecheck, lint, tests and build
```

## Deploy to Vercel (free Hobby plan)

1. Push this folder to a new GitHub repository:
   ```bash
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. Sign in at vercel.com with GitHub, choose **Add New → Project**, and import the repository.
3. Keep the detected defaults (framework: Next.js, build command `next build`). Add the environment variables listed in `.env.example` (see [docs/BACKEND.md](docs/BACKEND.md)); without them the portfolio still works, but the contact form, analytics and dashboard stay disabled.
4. Click **Deploy**. Vercel gives you a `https://<project>.vercel.app` URL.

The site reads Vercel's production URL at build time, so canonical links, the sitemap and social previews use the real domain automatically. If you later add a custom domain, set `NEXT_PUBLIC_SITE_URL` in Vercel → Project → Settings → Environment Variables and redeploy.

## Updating content

Edit `src/data/portfolio.ts`. Every section renders from it.

- **LinkedIn / GitHub / other profiles:** edit `personal.socials`, e.g.
  `{ label: "LinkedIn", href: "https://www.linkedin.com/in/<handle>", kind: "linkedin" }`.
  They appear in the hero, contact section, footer and structured data.
- **Project links:** add to a project's `links`, e.g.
  `{ label: "Live site", href: "https://…", kind: "live" }` or `kind: "repo"`. Projects without links show no link row.
- **Project screenshot:** put the image in `public/images/` and set the project's `image` (`src`, `alt`, `width`, `height`).
- **New job or project:** add an object to `experience` or `projects`.

## Replacing the resume

Replace `public/resume/Srikanth-Porandla-Resume.pdf` with the new file (same name), or change `personal.resumePath` and `personal.resumeFileName`.

The phone number is shown in the contact section. To hide it, delete the `phone` line in `src/data/portfolio.ts`.
