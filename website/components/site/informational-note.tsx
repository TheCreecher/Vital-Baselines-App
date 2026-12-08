import { ShieldAlert } from "lucide-react";

export function InformationalNote() {
  return (
    <aside className="flex gap-4 rounded-2xl border border-primary/50 bg-card p-6">
      <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-primary" strokeWidth={1.75} aria-hidden />
      <p className="leading-relaxed text-muted-foreground">
        <strong className="text-foreground">Informational only.</strong> Vital Baselines records, organizes and charts what you enter. It doesn&apos;t diagnose, interpret results, or recommend treatments, medications or doses. Talk with a qualified clinician about your health.
      </p>
    </aside>
  );
}
