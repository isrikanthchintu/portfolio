import { navItems, personal } from "@/data/portfolio";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { buttonStyles } from "@/components/ui/Button";
import { trackAttributes } from "@/lib/tracking/events";
import { CurrentYear } from "./CurrentYear";

async function getBuildYear() {
  "use cache";
  return new Date().getFullYear();
}

export async function Footer() {
  const buildYear = await getBuildYear();

  return (
    <footer className="border-t border-rule">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-display text-lg font-semibold text-ink">{personal.name}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">
            React.js developer building web applications with React, Next.js and TypeScript.
          </p>
          {personal.socials.length > 0 ? (
            <ul className="mt-4 flex gap-2">
              {personal.socials.map((s) => (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    {...trackAttributes("outbound_social_click", { platform: s.kind, location: "footer" })}
                    className={buttonStyles({ variant: "subtle", size: "icon" })}
                  >
                    <BrandIcon kind={s.kind} />
                    <span className="sr-only">{s.label} (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm sm:grid-cols-5 md:grid-cols-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="inline-flex min-h-10 items-center text-muted transition-colors hover:text-ink">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-rule">
        <div className="container-page flex flex-wrap items-center justify-between gap-3 py-5 text-sm text-muted">
          <p>
            © <CurrentYear buildYear={buildYear} /> {personal.name}
          </p>
          <a href="#home" className="inline-flex min-h-10 items-center underline-offset-4 transition-colors hover:text-ink hover:underline">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
