export const SUPPORT_EMAIL = "support@vitalbaselines.com";
export const NEWSLETTER_EMAIL = "newsletter@vitalbaselines.com";
export const APK_VERSION: string = "v0.10.3-alpha";
/** The newest .apk actually uploaded to GitHub Releases. Set to APK_VERSION once that release is published. */
export const DOWNLOAD_VERSION: string = "v0.5.2-alpha";
export const APK_URL = `https://github.com/TheCreecher/Vital-Baselines-App/releases/download/${DOWNLOAD_VERSION}/Vital_Baselines_${DOWNLOAD_VERSION}.apk`;
export const SUBSCRIBE_MAILTO = `mailto:${NEWSLETTER_EMAIL}?subject=Subscribe`;

export const APP_LOCK =
  "Optional App lock uses your face, fingerprint or device passcode. It's off until you turn it on in Settings, and then it protects both opening the app and every export.";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/alpha", label: "Get the Alpha" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy & Terms" },
] as const;
