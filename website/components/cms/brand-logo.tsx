"use client";

import { useRelease } from "@/components/cms/release-provider";
import { sanitizeUrl } from "@/lib/webCmsGuardrails";

function safe(url: string): string {
  try {
    const u = sanitizeUrl(url);
    return u.startsWith("mailto:") || u.startsWith("#") ? "" : u;
  } catch {
    return "";
  }
}

/** Brand (header) or footer logo from site_release_config, falling back to the VB mark. */
export function BrandLogo({ place }: { place: "brand" | "footer" }) {
  const { config } = useRelease();
  const src = safe(place === "brand" ? config.brand_logo_url : config.footer_logo_url || config.brand_logo_url);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={config.brand_logo_alt} className={place === "brand" ? "h-8 w-auto max-w-[8rem] rounded-lg object-contain" : "h-10 w-auto max-w-[10rem] object-contain"} />;
  }
  return (
    <picture>
      <source srcSet="/vb-mark-light.png" media="(prefers-color-scheme: light)" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/vb-mark-dark.png" alt="" width={32} height={32} className={place === "brand" ? "h-8 w-8 rounded-lg" : "h-10 w-10 rounded-xl"} />
    </picture>
  );
}
