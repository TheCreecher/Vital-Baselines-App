import Link from "next/link";

import { NewlyAttribution } from "@/components/ui/newly-attribution";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <span className="font-display text-base font-semibold">Vital Baselines</span>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            A personal record-keeping tool. It does not diagnose, treat or give medical advice. Talk with a clinician about your results.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <nav className="flex gap-5 text-sm text-muted-foreground">
            <Link href="/privacy" className="hover:text-foreground">
              Privacy &amp; terms
            </Link>
            <Link href="/support" className="hover:text-foreground">
              Support
            </Link>
          </nav>
          <NewlyAttribution />
        </div>
      </div>
    </footer>
  );
}
