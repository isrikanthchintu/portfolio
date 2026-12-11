import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "subtle" | "danger";
export type ButtonSize = "sm" | "md" | "icon";

const base =
  "group/btn inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-[color,background-color,border-color,opacity,transform,translate] duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-ink hover:not-disabled:bg-ink",
  secondary: "border border-rule text-ink hover:not-disabled:border-accent hover:not-disabled:text-accent",
  ghost: "text-ink underline decoration-rule decoration-2 underline-offset-4 hover:not-disabled:decoration-accent",
  subtle: "text-ink hover:not-disabled:bg-ink/10",
  danger: "border border-danger/50 text-danger hover:not-disabled:bg-danger/10",
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-12 px-6 text-button",
  icon: "size-11",
};

const ghostSizes: Record<ButtonSize, string> = {
  sm: "min-h-11 px-1 text-sm",
  md: "min-h-12 px-1 text-button",
  icon: "size-11",
};

export function buttonStyles({ variant = "primary", size = "md" }: { variant?: ButtonVariant; size?: ButtonSize } = {}) {
  return cn(base, variants[variant], variant === "ghost" ? ghostSizes[size] : sizes[size]);
}

interface ButtonLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function ButtonLink({ href, variant = "primary", size = "md", className, children, ...rest }: ButtonLinkProps) {
  return (
    <a href={href} className={cn(buttonStyles({ variant, size }), className)} {...rest}>
      {children}
    </a>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({ variant = "primary", size = "md", type = "button", className, children, ...rest }: ButtonProps) {
  return (
    <button type={type} className={cn(buttonStyles({ variant, size }), className)} {...rest}>
      {children}
    </button>
  );
}
