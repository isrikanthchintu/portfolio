import type { ReactNode } from "react";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { SiteShell } from "@/components/layout/SiteShell";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell>
      <AnalyticsTracker />
      {children}
    </SiteShell>
  );
}
