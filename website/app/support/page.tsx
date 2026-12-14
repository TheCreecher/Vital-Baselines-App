import type { Metadata } from "next";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { CmsBlocks } from "@/components/cms/cms-blocks";

import { SUPPORT_EMAIL } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Support",
  description: "Help with Vital Baselines: the alpha, backups, lab imports, reports and your data.",
};

const include = [
  "Your phone model, for example Galaxy S24 Ultra or iPhone 15",
  "The app version (shown in Copy diagnostic info)",
  "What you did, what you expected, and what happened instead",
  "The diagnostic info from Settings > Feedback > Copy diagnostic info",
];

export default function SupportPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 px-5 py-16 sm:py-20">
      <header className="flex flex-col gap-3">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Support</span>
        <h1 className="font-display text-5xl font-bold">How can we help?</h1>
      </header>

      <aside role="note" className="flex gap-4 rounded-2xl border-2 border-primary bg-primary/10 p-6">
        <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0 text-primary" strokeWidth={2} aria-hidden />
        <p className="leading-relaxed">
          <strong>Please don&apos;t email lab reports, screenshots of results, or other health records to {SUPPORT_EMAIL}.</strong> Describe the issue and use Copy diagnostic info in Settings &gt; Feedback. It includes no health values.
        </p>
      </aside>

      <section className="rounded-2xl border border-border bg-card p-7">
        <h2 className="font-display text-xl font-semibold">Contact</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary hover:underline">
            {SUPPORT_EMAIL}
          </a>{" "}
          for bug reports, feature suggestions and questions. You don&apos;t need to email to get the alpha. In the app, Settings &gt; Feedback opens your mail app with the address filled in.
        </p>
        <h3 className="mt-6 font-semibold">What to include</h3>
        <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
          {include.map((i) => (
            <li key={i} className="flex gap-3 leading-relaxed">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{i}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-sm text-muted-foreground">
        Want to try the Android alpha? See{" "}
        <Link href="/alpha" className="text-primary hover:underline">
          Get the Alpha
        </Link>
        . Vital Baselines doesn&apos;t give medical advice. For questions about your results, talk with your clinician. See{" "}
        <Link href="/privacy" className="text-primary hover:underline">
          Privacy &amp; Terms
        </Link>
        .
      </p>

      <CmsBlocks slug="/support" />
    </div>
  );
}
