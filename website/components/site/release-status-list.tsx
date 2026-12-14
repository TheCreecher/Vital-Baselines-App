"use client";

import { useChannelLive } from "@/components/cms/release-link";
import { useRelease } from "@/components/cms/release-provider";
import { IOS_TIMING, STORES_TIMING } from "@/lib/copy";
import { displayVersion } from "@/lib/release-defaults";

const on = "bg-primary text-primary-foreground";
const off = "border border-border text-muted-foreground";

export function ReleaseStatusList() {
  const { config } = useRelease();
  const ios = useChannelLive("ios-alpha");
  const play = useChannelLive("google-play");
  const store = useChannelLive("app-store");
  const rows = [
    { platform: "Android", state: `Alpha via .apk (${displayVersion(config.release_version)})`, tone: on },
    { platform: "iOS", state: ios ? "Alpha available to testers" : `IPA coming ${IOS_TIMING.toLowerCase()}`, tone: ios ? on : off },
    { platform: "Google Play", state: play ? "Available" : `Alpha release ${STORES_TIMING}`, tone: play ? on : off },
    { platform: "App Store", state: store ? "Available" : `Alpha release ${STORES_TIMING}`, tone: store ? on : off },
  ];
  return (
    <ul className="overflow-hidden rounded-2xl border border-border bg-card">
      {rows.map((s) => (
        <li key={s.platform} className="flex flex-col gap-2 border-t border-border px-5 py-4 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
          <span className="font-semibold">{s.platform}</span>
          <span className={`w-fit rounded-full px-3 py-1 text-xs font-medium sm:max-w-[60%] sm:text-right ${s.tone}`}>{s.state}</span>
        </li>
      ))}
    </ul>
  );
}
