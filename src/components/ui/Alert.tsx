import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AlertTone = "danger" | "warning" | "success" | "info";

const tones: Record<AlertTone, { box: string; icon: string; Icon: LucideIcon }> = {
  danger: { box: "border-danger/40 bg-danger/10", icon: "text-danger", Icon: CircleAlert },
  warning: { box: "border-warning/40 bg-warning/10", icon: "text-warning", Icon: TriangleAlert },
  success: { box: "border-success/40 bg-success/10", icon: "text-success", Icon: CircleCheck },
  info: { box: "border-info/40 bg-info/10", icon: "text-info", Icon: Info },
};

interface AlertProps {
  tone?: AlertTone;
  layout?: "box" | "flush";
  className?: string;
  children: ReactNode;
}

export function Alert({ tone = "danger", layout = "box", className, children }: AlertProps) {
  const { box, icon, Icon } = tones[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 px-4 py-3 text-sm text-ink",
        box,
        layout === "box" ? "rounded-inset border" : "border-b",
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", icon)} />
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}
