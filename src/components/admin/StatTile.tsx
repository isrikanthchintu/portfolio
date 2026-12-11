import type { LucideIcon } from "lucide-react";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

interface StatTileProps {
  label: string;
  value: number;
  caption?: string;
  icon: LucideIcon;
  emphasis?: boolean;
}

export function StatTile({ label, value, caption, icon: Icon, emphasis = false }: StatTileProps) {
  return (
    <div className={cn("card pad-card-sm flex min-w-0 flex-col gap-3 rounded-card", emphasis && "border-accent/40")}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm text-muted">{label}</p>
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full",
            emphasis ? "bg-accent text-accent-ink" : "bg-accent-soft text-accent",
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
        </span>
      </div>
      <p className="tnum font-display text-3xl font-semibold tracking-tight text-ink">{formatCount(value)}</p>
      {caption ? <p className="text-xs text-muted">{caption}</p> : null}
    </div>
  );
}
