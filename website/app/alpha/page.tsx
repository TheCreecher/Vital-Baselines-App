import type { Metadata } from "next";
import Link from "next/link";

import { CmsBlocks } from "@/components/cms/cms-blocks";
import { ReleaseLink } from "@/components/cms/release-link";
import { NewsletterSignup } from "@/components/site/newsletter-signup";
import { ReleaseStatusList } from "@/components/site/release-status-list";
import { IOS_TIMING, STORES_TIMING, SUPPORT_EMAIL } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Get the Alpha",
  description: "Download the Vital Baselines Android .apk alpha, see how to install it, and see when iOS and the app stores arrive.",
};

const steps = [
  {
    title: "Download the .apk",
    body: (
      <>
        On your Android phone,{" "}
        <a href="/go/android-alpha/" className="font-medium text-primary hover:underline">
          download the newest Android alpha .apk
        </a>
        . No sign-up needed.
      </>
    ),
  },
  {
    title: "Open the .apk and allow the install",
    body: (
      <>
        Open the .apk on your Android phone. When asked, allow installs from that source for the browser or file app you used: <strong className="text-foreground">Settings &gt; Apps &gt; Special app access &gt; Install unknown apps</strong>.
      </>
    ),
  },
  {
    title: "Install, then tidy up",
    body: <>Install the app. Afterwards you can turn that Install unknown apps permission back off if you like.</>,
  },
];

const meaning = [
  "Features may change between builds.",
  "Bugs are expected. Reports help.",
  "Your data stays on your phone, like it always will.",
  "Keep a backup (Reports > Export JSON) before installing a newer alpha build.",
];

export default function AlphaPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-14 px-5 py-16 sm:py-20">
      <header className="flex flex-col gap-4">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Get the Alpha</span>
        <h1 className="font-display text-5xl font-bold">Get Vital Baselines.</h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          On Android, install the alpha today directly from an .apk file. The iOS .ipa is coming {IOS_TIMING.toLowerCase()}, and Google Play and App Store alpha releases are planned for {STORES_TIMING}.
        </p>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-3">
            <ReleaseLink channel="android-alpha" className="w-fit rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5" />
            <ReleaseLink channel="ios-alpha" className="w-fit rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-card" />
            <ReleaseLink channel="google-play" className="w-fit rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-card" />
            <ReleaseLink channel="app-store" className="w-fit rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-card" />
          </div>
          <span className="font-mono text-xs text-muted-foreground">Hosted on GitHub Releases. No email or sign-up required.</span>
        </div>
      </header>

      <section aria-labelledby="stand" className="flex flex-col gap-5">
        <h2 id="stand" className="font-display text-2xl font-semibold">Where things stand</h2>
        <ReleaseStatusList />
      </section>

      <section aria-labelledby="install" className="flex flex-col gap-5">
        <h2 id="install" className="font-display text-2xl font-semibold">Installing the .apk on Android</h2>
        <ol className="flex flex-col gap-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-2xl border border-border bg-card p-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm font-semibold text-primary-foreground">{i + 1}</span>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-semibold">{s.title}</h3>
                <p className="leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="meaning" className="flex flex-col gap-5">
        <h2 id="meaning" className="font-display text-2xl font-semibold">What alpha means</h2>
        <ul className="flex flex-col gap-2.5">
          {meaning.map((m) => (
            <li key={m} className="flex gap-3 leading-relaxed text-muted-foreground">
              <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="help" className="flex flex-col gap-3 rounded-2xl border border-border p-6">
        <h2 id="help" className="font-display text-xl font-semibold">Bugs, suggestions and questions</h2>
        <p className="leading-relaxed text-muted-foreground">
          Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-primary hover:underline">
            {SUPPORT_EMAIL}
          </a>{" "}
          for bug reports, feature suggestions and questions. See{" "}
          <Link href="/support" className="font-medium text-primary hover:underline">
            Support
          </Link>{" "}
          for what to include.
        </p>
      </section>

      <CmsBlocks slug="/alpha" />

      <NewsletterSignup compact />
    </div>
  );
}
