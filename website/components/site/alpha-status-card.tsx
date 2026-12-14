"use client";

import Link from "next/link";

import { ReleaseLink, ReleaseVersion, useChannelLive } from "@/components/cms/release-link";
import { useRelease } from "@/components/cms/release-provider";
import { DOWNLOAD_VERSION } from "@/lib/copy";
import { displayVersion } from "@/lib/release-defaults";

const primary = "rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5";
const outline = "rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-background";

export function AlphaStatusCard() {
  const { config } = useRelease();
  const androidSaved = useChannelLive("android-alpha");
  const playLive = useChannelLive("google-play");
  const storeLive = useChannelLive("app-store");
  const version = displayVersion(config.release_version);
  const onFallback = !androidSaved && version !== displayVersion(DOWNLOAD_VERSION);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-primary/60 bg-card p-6 sm:p-7">
      <div className="absolute inset-y-0 left-0 w-1 bg-primary" aria-hidden />
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-sub">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
        </span>
        Status: Alpha testing
      </p>
      <p className="mt-3 max-w-2xl leading-relaxed text-foreground/90">
        {playLive || storeLive
          ? "Vital Baselines is rolling out in the stores. Alpha builds stay available for testers who want the newest changes first."
          : "Vital Baselines is not on the App Store or Google Play yet. iOS and Android preview builds are being tested now. Android testers can join the alpha by installing an .apk file directly."}
        <span className="mt-1 block font-mono text-sm text-sub">
          Current build: <ReleaseVersion />
        </span>
        {onFallback ? (
          <span className="mt-1 block text-sm text-muted-foreground">
            The {version} .apk is being posted. Until then the download below is {DOWNLOAD_VERSION}.
          </span>
        ) : null}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <ReleaseLink channel="android-alpha" className={primary} />
        <ReleaseLink channel="ios-alpha" className={outline} />
        <ReleaseLink channel="google-play" className={outline} />
        <ReleaseLink channel="app-store" className={outline} />
        <Link href="/alpha" className={outline}>
          How the alpha works
        </Link>
      </div>
    </div>
  );
}
