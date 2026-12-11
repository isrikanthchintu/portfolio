import { FileText } from "lucide-react";
import { LeadCaptureForm } from "./LeadCaptureForm";

export function ProjectsLeadPrompt() {
  return (
    <aside
      aria-labelledby="projects-lead-heading"
      className="card pad-card mt-8 grid gap-5 rounded-card lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center lg:gap-10"
    >
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <FileText aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h3 id="projects-lead-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
            Want the architecture notes or a quick walkthrough?
          </h3>
          <p className="mt-1 text-sm text-muted">Leave your LinkedIn URL or email and I&apos;ll follow up.</p>
        </div>
      </div>
      <LeadCaptureForm id="projects-lead" intent="project_followup" source="projects_prompt" submitLabel="Send" />
    </aside>
  );
}
