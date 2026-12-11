"use client";

import { CalendarDays, CalendarRange, Eye, RotateCw, Sun, Users } from "lucide-react";
import { useCallback, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useAdminResource } from "@/hooks/useAdminResource";
import { formatCount, formatDayLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fetchAnalytics } from "@/services/adminService";
import { ANALYTICS_RANGES, type AnalyticsRange, type AnalyticsSummary } from "@/types/admin";
import { ErrorState, LoadingState } from "./AsyncStates";
import { BarList } from "./BarList";
import { PageHeader } from "./PageHeader";
import { Panel } from "./Panel";
import { SegmentedControl } from "./SegmentedControl";
import { StatTile } from "./StatTile";
import { TREND_METRIC_LABELS, TrendChart, type TrendMetric, TrendTable } from "./TrendChart";

const RANGE_OPTIONS = ANALYTICS_RANGES.map((days) => ({ value: days, label: `${days} days` }));
const METRIC_OPTIONS = (Object.keys(TREND_METRIC_LABELS) as TrendMetric[]).map((value) => ({
  value,
  label: TREND_METRIC_LABELS[value],
}));
const VIEW_OPTIONS = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Table" },
] as const;

const selectSummary = (result: { summary: AnalyticsSummary }) => result.summary;

function deviceLabel(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function AnalyticsDashboard() {
  const [range, setRange] = useState<AnalyticsRange>(30);
  const [metric, setMetric] = useState<TrendMetric>("visitors");
  const [view, setView] = useState<"chart" | "table">("chart");

  const load = useCallback((signal: AbortSignal) => fetchAnalytics(range, signal), [range]);
  const { data, error, loading, reload } = useAdminResource(load, selectSummary);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Overview"
        description={
          data
            ? `${formatDayLabel(data.range.from)} – ${formatDayLabel(data.range.to)} · ${data.range.timeZone}`
            : "Visitor analytics for your portfolio"
        }
        actions={
          <>
            <SegmentedControl label="Date range" options={RANGE_OPTIONS} value={range} onChange={setRange} />
            <Button variant="secondary" size="icon" onClick={reload} disabled={loading}>
              <RotateCw aria-hidden="true" className={cn("size-4", loading && "animate-spin")} />
              <span className="sr-only">Refresh analytics</span>
            </Button>
          </>
        }
      />

      {!data && loading ? <LoadingState label="Loading analytics…" className="card min-h-80 rounded-card" /> : null}
      {!data && error ? <ErrorState message={error.message} onRetry={reload} className="card min-h-80 rounded-card" /> : null}

      {data ? (
        <div className={cn("flex flex-col gap-6 transition-opacity", loading && "opacity-60")} aria-busy={loading}>
          {error ? <Alert>Couldn&apos;t refresh: {error.message} Showing the last loaded data.</Alert> : null}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
            <StatTile label="Today's visitors" value={data.visitors.today} icon={Sun} caption="Since midnight" emphasis />
            <StatTile label="Last 7 days" value={data.visitors.last7Days} icon={CalendarDays} caption="Unique visitors" />
            <StatTile label="Last 30 days" value={data.visitors.last30Days} icon={CalendarRange} caption="Unique visitors" />
            <StatTile label="Unique visitors" value={data.totals.uniqueVisitors} icon={Users} caption="All time" />
            <StatTile label="Page views" value={data.totals.pageViews} icon={Eye} caption="All time" />
          </div>

          <Panel
            title="Daily trend"
            description={`${formatCount(data.rangeTotals.uniqueVisitors)} unique visitors and ${formatCount(data.rangeTotals.pageViews)} page views in the last ${data.range.days} days`}
            actions={
              <div className="flex flex-wrap gap-2">
                <SegmentedControl label="Metric" options={METRIC_OPTIONS} value={metric} onChange={setMetric} />
                <SegmentedControl label="View" options={VIEW_OPTIONS} value={view} onChange={setView} />
              </div>
            }
          >
            {view === "chart" ? <TrendChart points={data.daily} metric={metric} /> : <TrendTable points={data.daily} />}
          </Panel>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Devices" description="Unique visitors by device type">
              <BarList items={data.devices} metric="visitors" emptyTitle="No visits in this range" formatLabel={deviceLabel} />
            </Panel>
            <Panel title="Top pages" description="Page views by path">
              <BarList items={data.topPages} metric="pageViews" emptyTitle="No page views in this range" />
            </Panel>
            <Panel title="Referrers" description="Unique visitors by source">
              <BarList items={data.referrers} metric="visitors" emptyTitle="No referrers in this range" />
            </Panel>
          </div>
        </div>
      ) : null}
    </div>
  );
}
