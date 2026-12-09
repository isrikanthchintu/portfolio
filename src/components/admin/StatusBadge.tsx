import { CircleCheck, CircleDot, PhoneCall } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTACT_STATUS_LABELS, type ContactStatus } from "@/types/admin";

const styles: Record<ContactStatus, { className: string; Icon: typeof CircleDot }> = {
  new: { className: "bg-accent text-accent-ink", Icon: CircleDot },
  contacted: { className: "border border-accent/50 text-ink", Icon: PhoneCall },
  completed: { className: "border border-rule text-muted", Icon: CircleCheck },
};

export function StatusBadge({ status, className }: { status: ContactStatus; className?: string }) {
  const { className: tone, Icon } = styles[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium",
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {CONTACT_STATUS_LABELS[status]}
    </span>
  );
}
