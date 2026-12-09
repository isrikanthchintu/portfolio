import type { Metadata } from "next";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";

export const metadata: Metadata = { title: "Overview" };

export default function AdminOverviewPage() {
  return <AnalyticsDashboard />;
}
