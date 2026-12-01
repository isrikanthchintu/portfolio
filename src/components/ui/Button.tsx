import type { AnchorHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-[0.95rem] font-medium transition-[color,background-color,border-color,transform,box-shadow] duration-200 ease-out whitespace-nowrap active:scale-[0.97]";

const lift = "hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/10";

const variants: Record<Variant, string> = {
  primary: `bg-accent text-accent-ink hover:bg-ink hover:text-paper ${lift}`,
  secondary: `border border-ink/80 text-ink hover:bg-ink hover:text-paper ${lift}`,
  ghost: "text-ink underline decoration-rule decoration-2 underline-offset-4 hover:decoration-accent px-1",
};

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: Variant;
  children: ReactNode;
}

/** Every action on this site navigates or downloads, so buttons are links. */
export function ButtonLink({ href, variant = "primary", className, children, ...rest }: ButtonLinkProps) {
  return (
    <a href={href} className={cn(base, variants[variant], className)} {...rest}>
      {children}
    </a>
  );
}
