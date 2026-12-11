import type { ReactNode } from "react";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { BehaviorTracker } from "@/components/analytics/BehaviorTracker";
import { ThirdPartyAnalytics } from "@/components/analytics/ThirdPartyAnalytics";
import { SiteShell } from "@/components/layout/SiteShell";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell>
      <AnalyticsTracker />
      <BehaviorTracker />
      <ThirdPartyAnalytics />
      {children}
    </SiteShell>
  );
}
