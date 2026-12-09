import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "group/btn inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-medium transition-[color,background-color,border-color] duration-200 ease-out whitespace-nowrap";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-ink hover:bg-ink",
  secondary: "border border-rule text-ink hover:border-accent hover:text-accent",
  ghost: "text-ink underline decoration-rule decoration-2 underline-offset-4 hover:decoration-accent px-1",
};

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: Variant;
  children: ReactNode;
}

export function ButtonLink({ href, variant = "primary", className, children, ...rest }: ButtonLinkProps) {
  return (
    <a href={href} className={cn(base, variants[variant], className)} {...rest}>
      {children}
    </a>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export function Button({ variant = "primary", type = "button", className, children, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(base, variants[variant], "disabled:cursor-not-allowed disabled:opacity-60", className)}
      {...rest}
    >
      {children}
    </button>
  );
}
