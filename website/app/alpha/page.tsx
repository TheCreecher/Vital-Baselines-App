import type { Metadata } from "next";
import Link from "next/link";

import { NewsletterSignup } from "@/components/site/newsletter-signup";
import { APK_URL, APK_VERSION, DOWNLOAD_VERSION, SUPPORT_EMAIL } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Get the Alpha",
  description: "Download the Vital Baselines Android .apk alpha and see how to install it.",
};

const status = [
  { platform: "Android", state: `Alpha via .apk (${APK_VERSION})`, tone: "bg-primary text-primary-foreground" },
  { platform: "iOS", state: "Preview builds in internal testing. No public install yet.", tone: "border border-border text-muted-foreground" },
  { platform: "App Store / Google Play", state: "Not released", tone: "border border-border text-muted-foreground" },
];

const steps = [
  {
    title: "Download the .apk",
    body: (
      <>
        On your Android phone,{" "}
        <a href={APK_URL} download className="font-medium text-primary hover:underline">
          download Vital_Baselines_{DOWNLOAD_VERSION}.apk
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
        <h1 className="font-display text-5xl font-bold">Android alpha, ready to install.</h1>
        <p className="text-lg leading-relaxed text-muted-foreground">
          Vital Baselines isn&apos;t in the app stores yet. Android testers can install the alpha directly from an .apk file.
        </p>
        <div className="flex flex-col gap-2">
          <a href={APK_URL} download className="w-fit rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
            Download .apk ({DOWNLOAD_VERSION})
          </a>
          <span className="font-mono text-xs text-muted-foreground">Hosted on GitHub Releases. No email or sign-up required.</span>
        </div>
      </header>

      <section aria-labelledby="stand" className="flex flex-col gap-5">
        <h2 id="stand" className="font-display text-2xl font-semibold">Where things stand</h2>
        <ul className="overflow-hidden rounded-2xl border border-border bg-card">
          {status.map((s) => (
            <li key={s.platform} className="flex flex-col gap-2 border-t border-border px-5 py-4 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
              <span className="font-semibold">{s.platform}</span>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-medium sm:max-w-[60%] sm:text-right ${s.tone}`}>{s.state}</span>
            </li>
          ))}
        </ul>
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

      <NewsletterSignup compact />
    </div>
  );
}
