import Link from "next/link";

import { APK_URL, APK_VERSION, DOWNLOAD_VERSION } from "@/lib/copy";

export function AlphaStatusCard() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/60 bg-card p-6 sm:p-7">
      <div className="absolute inset-y-0 left-0 w-1 bg-primary" aria-hidden />
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-sub">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        Status: Android .apk Alpha Phase
      </p>
      <p className="mt-3 max-w-2xl leading-relaxed text-foreground/90">
        Vital Baselines is not on the App Store or Google Play yet. iOS and Android preview builds are being tested now. Android testers can join the alpha by installing an .apk file directly.
        <span className="mt-1 block font-mono text-sm text-sub">Current build: {APK_VERSION}</span>
        {APK_VERSION === DOWNLOAD_VERSION ? null : (
          <span className="mt-1 block text-sm text-muted-foreground">
            The {APK_VERSION} .apk is being posted. Until then the download below is {DOWNLOAD_VERSION}.
          </span>
        )}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <a href={APK_URL} download className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
          Download .apk ({DOWNLOAD_VERSION})
        </a>
        <Link href="/alpha" className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-background">
          How the alpha works
        </Link>
      </div>
    </div>
  );
}
