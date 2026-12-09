import { CircleAlert, Inbox, LoaderCircle, RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function LoadingState({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={cn("flex min-h-40 items-center justify-center gap-3 text-sm text-muted", className)}>
      <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-accent" />
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex min-h-40 flex-col items-center justify-center gap-4 text-center", className)}>
      <span className="grid size-11 place-items-center rounded-full bg-danger/10 text-danger">
        <CircleAlert aria-hidden="true" className="size-5" />
      </span>
      <p className="max-w-sm text-sm text-ink">{message}</p>
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry} className="min-h-10 px-4 text-sm">
          <RotateCw aria-hidden="true" className="size-4" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, children, className }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-40 flex-col items-center justify-center gap-2 text-center", className)}>
      <span className="grid size-11 place-items-center rounded-full bg-accent-soft text-accent">
        <Inbox aria-hidden="true" className="size-5" />
      </span>
      <p className="font-medium text-ink">{title}</p>
      {children ? <div className="max-w-sm text-sm text-muted">{children}</div> : null}
    </div>
  );
}
