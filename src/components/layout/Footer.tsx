import { navItems, personal } from "@/data/portfolio";
import { BrandIcon } from "@/components/ui/BrandIcon";
import { CurrentYear } from "./CurrentYear";

async function getBuildYear() {
  "use cache";
  return new Date().getFullYear();
}

export async function Footer() {
  const buildYear = await getBuildYear();

  return (
    <footer className="border-t border-rule bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto]">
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
                    className="inline-flex size-11 items-center justify-center rounded-md text-muted hover:bg-ink/5 hover:text-ink"
                  >
                    <BrandIcon kind={s.kind} />
                    <span className="sr-only">{s.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm sm:grid-cols-4 md:grid-cols-2">
            {navItems.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="inline-flex min-h-9 items-center text-muted hover:text-ink">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-rule">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-sm text-muted sm:px-8">
          <p>
            © <CurrentYear buildYear={buildYear} /> {personal.name}
          </p>
          <a href="#home" className="inline-flex min-h-9 items-center underline-offset-4 hover:text-ink hover:underline">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
