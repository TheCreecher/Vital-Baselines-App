export const SUPPORT_EMAIL = "support@vitalbaselines.com";
export const NEWSLETTER_EMAIL = "newsletter@vitalbaselines.com";
export const ALPHA_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=Alpha%20access%20request`;
export const SUBSCRIBE_MAILTO = `mailto:${NEWSLETTER_EMAIL}?subject=Subscribe`;

export const APP_LOCK =
  "Optional App lock uses your face, fingerprint or device passcode. It's off until you turn it on in Settings, and then it protects both opening the app and every export.";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/alpha", label: "Get the Alpha" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy & Terms" },
] as const;
