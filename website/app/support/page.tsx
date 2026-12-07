import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Support",
  description: "Help with Vital Baselines: backups, lab imports, reports and your data.",
};

// The support address the app owner provides. Keep it empty until a real, monitored inbox exists.
const SUPPORT_EMAIL = "support@vitalbaselines.com";

export default function SupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-20">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Support</span>
      <h1 className="mt-3 font-display text-5xl font-bold">How can we help?</h1>

      <div className="mt-10 rounded-2xl border border-border bg-card/60 p-7">
        <h2 className="font-display text-xl font-semibold">Contact</h2>
        {SUPPORT_EMAIL ? (
          <p className="mt-3 leading-relaxed text-muted-foreground">
            Email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-primary hover:underline">
              {SUPPORT_EMAIL}
            </a>{" "}
            with your phone model and app version. Please don&apos;t send lab reports or other health records by email.
          </p>
        ) : (
          <p className="mt-3 leading-relaxed text-muted-foreground">A support email address will be posted here soon.</p>
        )}
      </div>

      <p className="mt-12 text-sm text-muted-foreground">
        Vital Baselines doesn&apos;t give medical advice. For questions about your results, talk with your clinician. See{" "}
        <Link href="/privacy" className="text-primary hover:underline">
          privacy &amp; terms
        </Link>
        .
      </p>
    </div>
  );
}
