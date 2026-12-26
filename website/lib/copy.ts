export const SUPPORT_EMAIL = "support@vitalbaselines.com";
export const NEWSLETTER_EMAIL = "newsletter@vitalbaselines.com";
export const APK_VERSION: string = "v0.15.0-alpha";
/** The newest .apk actually uploaded to GitHub Releases. File names changed at v0.10.3, so APK_URL is the exact link. */
export const DOWNLOAD_VERSION: string = "v0.13.0-alpha";
export const APK_URL = "https://github.com/TheCreecher/Vital-Baselines-App/releases/download/v0.10.3-alpha/VitalBaselines_v0.10.3-alpha.apk";
/** Planned store timing, shown on Get the App. */
export const IOS_TIMING = "Late December 2026 to January 2027";
export const STORES_TIMING = "January to February 2027";
export const SUBSCRIBE_MAILTO = `mailto:${NEWSLETTER_EMAIL}?subject=Subscribe`;
export const APP_LOCK =
  "Optional App lock uses your face, fingerprint or device passcode. It's off until you turn it on in Settings, and then it protects both opening the app and every export.";
export const TESTER_MIGRATION_NOTE =
  "Switching from the preview .apk to com.vitalbaselines.app is a fresh install, not an upgrade. Run Reports > Export JSON on the preview build first, install the new package, then restore that file. Nothing transfers in place.";
export const NAV = [
  { href: "/", label: "Home" },
  { href: "/alpha", label: "Get the Alpha" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy & Terms" },
] as const;
