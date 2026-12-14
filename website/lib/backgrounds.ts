import type { CSSProperties } from "react";

import { sanitizeUrl } from "@/lib/webCmsGuardrails";

/** A background is either one of these presets or an image URL (https:// or a /path on this site). */
export const BACKGROUND_PRESETS = [
  { key: "", label: "Default" },
  { key: "plain", label: "Plain" },
  { key: "panel", label: "Card panel" },
  { key: "grid", label: "Instrument grid" },
  { key: "glow", label: "Teal glow" },
  { key: "contrast", label: "High contrast" },
] as const;

const PRESET_CLASS: Record<string, string> = {
  "": "",
  plain: "bg-background",
  panel: "bg-card/60",
  grid: "bg-grid",
  glow: "bg-glow",
  contrast: "bg-foreground text-background",
};

export interface ResolvedBackground {
  className: string;
  style?: CSSProperties;
}

export function isPreset(value: string) {
  return value in PRESET_CLASS;
}

export function resolveBackground(value: string | null | undefined): ResolvedBackground {
  const v = (value ?? "").trim();
  if (isPreset(v)) return { className: PRESET_CLASS[v] ?? "" };
  try {
    const url = sanitizeUrl(v);
    if (!url || url.startsWith("mailto:") || url.startsWith("#")) return { className: "" };
    return {
      className: "bg-cover bg-center",
      style: { backgroundImage: `linear-gradient(rgb(var(--background) / 0.72), rgb(var(--background) / 0.86)), url(${JSON.stringify(url)})` },
    };
  } catch {
    return { className: "" };
  }
}

/** Validates what the editor saves: a preset key, or a safe image URL. Throws with a readable message. */
export function cleanBackground(value: string): string {
  const v = value.trim();
  if (isPreset(v)) return v;
  const url = sanitizeUrl(v);
  if (url.startsWith("mailto:") || url.startsWith("#")) throw new Error("A background must be a preset or an image URL.");
  return url;
}
