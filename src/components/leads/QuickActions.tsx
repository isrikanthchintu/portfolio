"use client";

import { CalendarClock, FileText, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { LEAD_INTENT_LABELS, type LeadIntent } from "@/lib/leads/validation";
import { trackEvent } from "@/services/trackingService";
import { ToggleChip } from "@/components/ui/ToggleChip";
import { LeadCaptureForm } from "./LeadCaptureForm";

const ACTIONS: { intent: LeadIntent; icon: LucideIcon; submitLabel: string }[] = [
  { intent: "architecture_notes", icon: FileText, submitLabel: "Request notes" },
  { intent: "intro_call", icon: CalendarClock, submitLabel: "Request a chat" },
  { intent: "quick_connect", icon: Zap, submitLabel: "Connect" },
];

export function QuickActions() {
  const [selected, setSelected] = useState<LeadIntent | null>(null);
  const action = ACTIONS.find((a) => a.intent === selected) ?? null;

  const select = (intent: LeadIntent) => {
    if (intent === selected) {
      setSelected(null);
      return;
    }
    setSelected(intent);
    trackEvent("lead_intent_select", { intent });
  };

  return (
    <div className="mt-10">
      <p id="quick-actions-heading" className="text-sm font-medium text-ink">
        Prefer something quicker?
      </p>
      <div role="group" aria-labelledby="quick-actions-heading" className="mt-3 flex flex-wrap gap-2">
        {ACTIONS.map(({ intent, icon: Icon }) => (
          <ToggleChip
            key={intent}
            pressed={selected === intent}
            aria-controls="quick-action-panel"
            onClick={() => select(intent)}
          >
            <Icon aria-hidden="true" className="size-4" />
            {LEAD_INTENT_LABELS[intent]}
          </ToggleChip>
        ))}
      </div>
      <div id="quick-action-panel">
        {action ? (
          <LeadCaptureForm
            key={action.intent}
            id={`quick-${action.intent}`}
            intent={action.intent}
            source="contact_quick_action"
            submitLabel={action.submitLabel}
            showNote
            className="card pad-card-sm mt-4 rounded-card"
          />
        ) : null}
      </div>
    </div>
  );
}
