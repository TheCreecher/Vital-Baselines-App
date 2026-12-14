import { APK_URL, APK_VERSION } from "@/lib/copy";
import type { ReleaseChannel, ReleaseConfig } from "@/lib/cms-types";

/** Shown only until the site_release_config row loads (or when it can't). Never written to the database. */
export const RELEASE_FALLBACK: ReleaseConfig = {
  release_version: APK_VERSION,
  brand_logo_url: "",
  brand_logo_alt: "Vital Baselines",
  footer_logo_url: "",
  global_background_style: "",
  android_alpha_label: `Android Alpha (${APK_VERSION})`,
  android_alpha_url: "",
  ios_alpha_label: `iOS Alpha (${APK_VERSION})`,
  ios_alpha_url: "",
  google_play_label: "Get it on Google Play",
  google_play_url: "",
  app_store_label: "Download on the App Store",
  app_store_url: "",
};

export const CHANNELS: { channel: ReleaseChannel; urlKey: keyof ReleaseConfig; labelKey: keyof ReleaseConfig; name: string }[] = [
  { channel: "android-alpha", urlKey: "android_alpha_url", labelKey: "android_alpha_label", name: "Android alpha" },
  { channel: "ios-alpha", urlKey: "ios_alpha_url", labelKey: "ios_alpha_label", name: "iOS alpha" },
  { channel: "google-play", urlKey: "google_play_url", labelKey: "google_play_label", name: "Google Play" },
  { channel: "app-store", urlKey: "app_store_url", labelKey: "app_store_label", name: "App Store" },
];

/** The link a channel resolves to. Android alpha falls back to the newest .apk on GitHub Releases. */
export function channelURL(config: ReleaseConfig, channel: ReleaseChannel): string {
  const entry = CHANNELS.find((c) => c.channel === channel);
  if (!entry) return "";
  const url = String(config[entry.urlKey] ?? "").trim();
  if (url) return url;
  if (channel === "android-alpha") return APK_URL;
  return "";
}

/** Normalizes a version for display: "0.10.3" and "v0.10.3" both read "v0.10.3". */
export function displayVersion(v: string): string {
  const t = v.trim();
  if (!t) return APK_VERSION;
  return t.startsWith("v") ? t : `v${t}`;
}
