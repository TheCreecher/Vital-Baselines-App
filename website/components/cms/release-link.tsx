"use client";

import { useRelease } from "@/components/cms/release-provider";
import { APK_URL, DOWNLOAD_VERSION } from "@/lib/copy";
import type { ReleaseChannel } from "@/lib/cms-types";
import { CHANNELS, channelURL, displayVersion } from "@/lib/release-defaults";

/** The newest build version, live from site_release_config. */
export function ReleaseVersion() {
  const { config } = useRelease();
  return <>{displayVersion(config.release_version)}</>;
}

/**
 * A download button for a release channel. Android alpha falls back to the newest .apk on GitHub
 * Releases until a link is saved; other channels render nothing until they have a real URL.
 */
export function ReleaseLink({ channel, className, fallbackLabel }: { channel: ReleaseChannel; className: string; fallbackLabel?: string }) {
  const { config } = useRelease();
  const entry = CHANNELS.find((c) => c.channel === channel);
  const savedUrl = entry ? String(config[entry.urlKey] ?? "").trim() : "";
  const url = channelURL(config, channel);
  if (!url || !entry) return null;
  const usingFallback = channel === "android-alpha" && savedUrl === "" && url === APK_URL;
  const label = usingFallback ? (fallbackLabel ?? `Download .apk (${DOWNLOAD_VERSION})`) : String(config[entry.labelKey] || entry.name);
  return (
    <a href={`/go/${channel}/`} className={className}>
      {label}
    </a>
  );
}

/** True when a channel has a saved link (store badges only show then). */
export function useChannelLive(channel: ReleaseChannel): boolean {
  const { config } = useRelease();
  const entry = CHANNELS.find((c) => c.channel === channel);
  return entry ? String(config[entry.urlKey] ?? "").trim() !== "" : false;
}
