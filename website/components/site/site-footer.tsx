import Link from "next/link";

import { BrandLogo } from "@/components/cms/brand-logo";
import { StaffFooterLink } from "@/components/cms/staff-links";
import { NewlyAttribution } from "@/components/ui/newly-attribution";
import { NAV, NEWSLETTER_EMAIL, SUPPORT_EMAIL } from "@/lib/copy";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-[1.2fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo place="footer" />
            <span className="font-display text-base font-semibold">Vital Baselines</span>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            Not medical advice. Vital Baselines is a personal record-keeping tool. It doesn&apos;t diagnose, treat or recommend treatments. Talk with a qualified clinician about your health.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-sub">Pages</span>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="w-fit text-muted-foreground hover:text-foreground">
              {item.label}
            </Link>
          ))}
          <StaffFooterLink />
        </nav>
        <div className="flex flex-col gap-2 text-sm">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-sub">Email</span>
          <a href={`mailto:${SUPPORT_EMAIL}`} className="w-fit break-all text-muted-foreground hover:text-primary">
            {SUPPORT_EMAIL}
          </a>
          <a href={`mailto:${NEWSLETTER_EMAIL}`} className="w-fit break-all text-muted-foreground hover:text-primary">
            {NEWSLETTER_EMAIL}
          </a>
          <div className="pt-4">
            <NewlyAttribution />
          </div>
        </div>
      </div>
    </footer>
  );
}
