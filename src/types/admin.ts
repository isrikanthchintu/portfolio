export const CONTACT_STATUSES = ["new", "contacted", "completed"] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export type EmailStatus = "pending" | "sent" | "failed";

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  new: "New",
  contacted: "Contacted",
  completed: "Completed",
};

export function isContactStatus(value: unknown): value is ContactStatus {
  return typeof value === "string" && (CONTACT_STATUSES as readonly string[]).includes(value);
}

export interface ContactRequest {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string | null;
  status: ContactStatus;
  email_status: EmailStatus;
  created_at: string;
  updated_at: string;
}

export interface ContactListResult {
  rows: ContactRequest[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ContactFilters {
  search: string;
  status: ContactStatus | null;
}

export interface BreakdownItem {
  label: string;
  pageViews: number;
  visitors: number;
}

export interface DailyPoint {
  date: string;
  pageViews: number;
  visitors: number;
}

export interface AnalyticsSummary {
  range: { days: number; from: string; to: string; timeZone: string };
  totals: { pageViews: number; uniqueVisitors: number };
  rangeTotals: { pageViews: number; uniqueVisitors: number };
  visitors: { today: number; last7Days: number; last30Days: number };
  daily: DailyPoint[];
  devices: BreakdownItem[];
  topPages: BreakdownItem[];
  referrers: BreakdownItem[];
}

export const ANALYTICS_RANGES = [7, 30, 90] as const;

export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

export interface AdminSession {
  email: string;
}
