import { formatCount, formatPercent } from "@/lib/format";
import type { BreakdownItem } from "@/types/admin";
import { EmptyState } from "./AsyncStates";

type Metric = "visitors" | "pageViews";

interface BarListProps {
  items: BreakdownItem[];
  metric: Metric;
  emptyTitle: string;
  formatLabel?: (label: string) => string;
}

const METRIC_NAMES: Record<Metric, string> = { visitors: "visitors", pageViews: "page views" };

export function BarList({ items, metric, emptyTitle, formatLabel = (label) => label }: BarListProps) {
  if (items.length === 0) return <EmptyState title={emptyTitle} className="min-h-32" />;

  const max = Math.max(...items.map((item) => item[metric]), 1);
  const total = items.reduce((sum, item) => sum + item[metric], 0);

  return (
    <ol className="flex flex-col gap-3">
      {items.map((item) => {
        const value = item[metric];
        const label = formatLabel(item.label);
        const tooltip = `${label}: ${formatCount(item.visitors)} visitors, ${formatCount(item.pageViews)} page views (${formatPercent(value, total)} of ${METRIC_NAMES[metric]} shown)`;
        return (
          <li key={item.label} title={tooltip} className="group/bar">
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-ink">{label}</span>
              <span className="tnum shrink-0 font-medium text-ink">
                {formatCount(value)}
                <span className="sr-only">
                  {" "}
                  {METRIC_NAMES[metric]}, {formatPercent(value, total)}
                </span>
              </span>
            </div>
            <div className="h-2.5 w-full" aria-hidden="true">
              <div
                className="h-full rounded-r-[4px] bg-accent transition-opacity duration-150 group-hover/bar:opacity-80"
                style={{ width: `${Math.max((value / max) * 100, value > 0 ? 2 : 0)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
