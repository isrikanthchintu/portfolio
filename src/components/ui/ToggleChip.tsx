import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ToggleChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-pressed"> {
  pressed: boolean;
  children: ReactNode;
}

export function ToggleChip({ pressed, className, children, type = "button", ...rest }: ToggleChipProps) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200",
        pressed
          ? "border-accent bg-accent text-accent-ink"
          : "border-rule text-muted hover:border-accent hover:text-ink",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
