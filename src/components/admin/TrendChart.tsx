"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useId, useMemo, useRef, useState } from "react";
import { formatCount, formatDayLabel } from "@/lib/format";
import type { DailyPoint } from "@/types/admin";

export type TrendMetric = "visitors" | "pageViews";

export const TREND_METRIC_LABELS: Record<TrendMetric, string> = { visitors: "Visitors", pageViews: "Page views" };

const HEIGHT = 260;
const PAD = { top: 20, right: 16, bottom: 30, left: 44 };

function niceStep(max: number, targetTicks = 4): number {
  if (max <= targetTicks) return 1;
  const raw = max / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const residual = raw / magnitude;
  const nice = residual > 5 ? 10 : residual > 2 ? 5 : residual > 1 ? 2 : 1;
  return nice * magnitude;
}

function showsAxisLabel(index: number, last: number, every: number): boolean {
  if (index === last) return true;
  return index % every === 0 && last - index >= every * 0.6;
}

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

interface TrendChartProps {
  points: DailyPoint[];
  metric: TrendMetric;
}

export function TrendChart({ points, metric }: TrendChartProps) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const descriptionId = useId();

  const geometry = useMemo(() => {
    const plotWidth = Math.max(width - PAD.left - PAD.right, 0);
    const plotHeight = HEIGHT - PAD.top - PAD.bottom;
    const max = Math.max(...points.map((p) => p[metric]), 0);
    const step = niceStep(max);
    const yMax = Math.max(step * Math.ceil(max / step), step);
    const ticks = Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step);
    const x = (i: number) => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * plotWidth : plotWidth / 2);
    const y = (v: number) => PAD.top + plotHeight - (v / yMax) * plotHeight;
    const coords = points.map((p, i) => [x(i), y(p[metric])] as const);
    const line = coords.map(([cx, cy], i) => `${i === 0 ? "M" : "L"}${cx.toFixed(1)},${cy.toFixed(1)}`).join("");
    const baseline = PAD.top + plotHeight;
    const area = coords.length
      ? `${line}L${coords[coords.length - 1][0].toFixed(1)},${baseline}L${coords[0][0].toFixed(1)},${baseline}Z`
      : "";
    const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotWidth / 72))));
    return { plotWidth, plotHeight, ticks, x, y, coords, line, area, baseline, labelEvery };
  }, [points, metric, width]);

  const total = points.reduce((sum, p) => sum + p[metric], 0);
  const peak = points.reduce<DailyPoint | null>((best, p) => (!best || p[metric] > best[metric] ? p : best), null);
  const active = activeIndex !== null ? points[activeIndex] : null;
  const last = points.length - 1;

  function indexFromPointer(event: PointerEvent<SVGSVGElement>): number {
    const rect = event.currentTarget.getBoundingClientRect();
    const relative = event.clientX - rect.left - PAD.left;
    if (points.length <= 1 || geometry.plotWidth === 0) return 0;
    const index = Math.round((relative / geometry.plotWidth) * (points.length - 1));
    return Math.min(Math.max(index, 0), points.length - 1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!points.length) return;
    const current = activeIndex ?? last;
    const next =
      event.key === "ArrowLeft" ? current - 1
      : event.key === "ArrowRight" ? current + 1
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    setActiveIndex(Math.min(Math.max(next, 0), last));
  }

  const tooltipLeft = active && activeIndex !== null ? geometry.x(activeIndex) : 0;
  const tooltipAlignRight = tooltipLeft > width * 0.65;

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
      tabIndex={0}
      role="group"
      aria-label={`Daily ${TREND_METRIC_LABELS[metric].toLowerCase()} chart. Use the left and right arrow keys to read each day.`}
      aria-describedby={descriptionId}
      onKeyDown={handleKeyDown}
      onBlur={() => setActiveIndex(null)}
    >
      <p id={descriptionId} className="sr-only">
        {formatCount(total)} {TREND_METRIC_LABELS[metric].toLowerCase()} over {points.length} days.
        {peak ? ` Busiest day: ${formatDayLabel(peak.date)} with ${formatCount(peak[metric])}.` : ""}
      </p>

      {width > 0 ? (
        <svg
          width={width}
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          className="block touch-pan-y select-none"
          aria-hidden="true"
          onPointerMove={(event) => setActiveIndex(indexFromPointer(event))}
          onPointerDown={(event) => setActiveIndex(indexFromPointer(event))}
          onPointerLeave={() => setActiveIndex(null)}
        >
          {geometry.ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={geometry.y(tick)}
                y2={geometry.y(tick)}
                stroke="var(--rule)"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 10}
                y={geometry.y(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-muted text-[11px] tnum"
              >
                {formatCount(tick)}
              </text>
            </g>
          ))}

          {points.map((p, i) =>
            showsAxisLabel(i, last, geometry.labelEvery) ? (
              <text
                key={p.date}
                x={geometry.x(i)}
                y={HEIGHT - 8}
                textAnchor={i === 0 && points.length > 1 ? "start" : i === last && points.length > 1 ? "end" : "middle"}
                className="fill-muted text-[11px]"
              >
                {formatDayLabel(p.date)}
              </text>
            ) : null,
          )}

          <path d={geometry.area} fill="var(--accent)" fillOpacity={0.1} />
          <path d={geometry.line} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {points.length > 0 && activeIndex === null ? (
            <g>
              <circle cx={geometry.coords[last][0]} cy={geometry.coords[last][1]} r={6} fill="var(--surface)" />
              <circle cx={geometry.coords[last][0]} cy={geometry.coords[last][1]} r={4} fill="var(--accent)" />
              <text
                x={geometry.coords[last][0] - 8}
                y={geometry.coords[last][1] - 10}
                textAnchor="end"
                className="fill-ink text-[12px] font-semibold tnum"
              >
                {formatCount(points[last][metric])}
              </text>
            </g>
          ) : null}

          {active && activeIndex !== null ? (
            <g>
              <line
                x1={geometry.coords[activeIndex][0]}
                x2={geometry.coords[activeIndex][0]}
                y1={PAD.top}
                y2={geometry.baseline}
                stroke="var(--muted)"
                strokeOpacity={0.5}
                strokeWidth={1}
              />
              <circle cx={geometry.coords[activeIndex][0]} cy={geometry.coords[activeIndex][1]} r={6} fill="var(--surface)" />
              <circle cx={geometry.coords[activeIndex][0]} cy={geometry.coords[activeIndex][1]} r={4} fill="var(--accent)" />
            </g>
          ) : null}
        </svg>
      ) : (
        <div style={{ height: HEIGHT }} />
      )}

      {active ? (
        <div
          className="glass pointer-events-none absolute top-2 z-10 min-w-40 rounded-xl border px-3 py-2 text-sm shadow-lg"
          style={tooltipAlignRight ? { right: width - tooltipLeft + 12 } : { left: tooltipLeft + 12 }}
        >
          <p className="text-xs text-muted">{formatDayLabel(active.date, true)}</p>
          {(["visitors", "pageViews"] as const).map((key) => (
            <p key={key} className="mt-1 flex items-center justify-between gap-4">
              <span className="flex items-center gap-2 text-muted">
                <span
                  aria-hidden="true"
                  className={key === metric ? "h-0.5 w-3 rounded bg-accent" : "h-0.5 w-3 rounded bg-muted/50"}
                />
                {TREND_METRIC_LABELS[key]}
              </span>
              <span className="tnum font-semibold text-ink">{formatCount(active[key])}</span>
            </p>
          ))}
        </div>
      ) : null}

      <p aria-live="polite" className="sr-only">
        {active
          ? `${formatDayLabel(active.date, true)}: ${formatCount(active.visitors)} visitors, ${formatCount(active.pageViews)} page views`
          : ""}
      </p>
    </div>
  );
}

export function TrendTable({ points }: { points: DailyPoint[] }) {
  return (
    <div className="max-h-80 overflow-auto rounded-xl border border-rule">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Daily visitors and page views</caption>
        <thead className="sticky top-0 bg-surface text-muted">
          <tr>
            <th scope="col" className="px-4 py-2 font-medium">Date</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Visitors</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Page views</th>
          </tr>
        </thead>
        <tbody>
          {[...points].reverse().map((p) => (
            <tr key={p.date} className="border-t border-rule">
              <th scope="row" className="px-4 py-2 font-normal text-ink">{formatDayLabel(p.date, true)}</th>
              <td className="tnum px-4 py-2 text-right text-ink">{formatCount(p.visitors)}</td>
              <td className="tnum px-4 py-2 text-right text-ink">{formatCount(p.pageViews)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
