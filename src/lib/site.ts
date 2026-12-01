/**
 * Resolves the public URL of the site.
 * 1. NEXT_PUBLIC_SITE_URL (set this when you add a custom domain)
 * 2. Vercel's production domain, provided automatically at build time
 * 3. localhost for local development
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();
