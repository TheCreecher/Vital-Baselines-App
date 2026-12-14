import { ArrowUpRight } from "lucide-react";

import type { SiteBlock } from "@/lib/cms-types";
import { resolveBackground } from "@/lib/backgrounds";
import { sanitizeUrl } from "@/lib/webCmsGuardrails";

function safeUrl(raw: string): string {
  try {
    return sanitizeUrl(raw);
  } catch {
    return "";
  }
}

function Paragraphs({ text, className }: { text: string; className: string }) {
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <>
      {parts.map((p, i) => (
        <p key={i} className={`whitespace-pre-line ${className}`}>
          {p}
        </p>
      ))}
    </>
  );
}

function Inner({ block }: { block: SiteBlock }) {
  if (block.block_type === "header") {
    return (
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-4xl font-bold sm:text-5xl">{block.heading}</h2>
        {block.body_text ? <Paragraphs text={block.body_text} className="max-w-3xl text-lg leading-relaxed text-muted-foreground" /> : null}
      </div>
    );
  }
  if (block.block_type === "button") {
    const href = safeUrl(block.button_url);
    if (!href || !block.button_label) return null;
    const external = block.button_target === "_blank";
    return (
      <div className="flex flex-col gap-2">
        {block.heading ? <h3 className="font-display text-xl font-semibold">{block.heading}</h3> : null}
        <a
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
          {block.button_label}
          {external ? <ArrowUpRight className="h-4 w-4" aria-hidden /> : null}
        </a>
      </div>
    );
  }
  if (block.block_type === "media") {
    const src = safeUrl(block.media_url);
    if (!src || src.startsWith("mailto:") || src.startsWith("#")) return null;
    return (
      <figure className="flex flex-col gap-3">
        {block.heading ? <h3 className="font-display text-2xl font-semibold">{block.heading}</h3> : null}
        <div className="overflow-hidden rounded-2xl border border-border bg-card p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={block.media_alt} loading="lazy" className="h-auto w-full rounded-xl" />
        </div>
        {block.body_text ? <figcaption className="text-sm text-muted-foreground">{block.body_text}</figcaption> : null}
      </figure>
    );
  }
  if (block.block_type === "section") {
    return (
      <div className="flex flex-col gap-3">
        {block.heading ? <h2 className="font-display text-3xl font-bold sm:text-4xl">{block.heading}</h2> : null}
        {block.body_text ? <Paragraphs text={block.body_text} className="max-w-3xl leading-relaxed text-muted-foreground" /> : null}
      </div>
    );
  }
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      {block.heading ? <h3 className="font-display text-2xl font-semibold">{block.heading}</h3> : null}
      {block.body_text ? <Paragraphs text={block.body_text} className="leading-relaxed text-muted-foreground" /> : null}
    </div>
  );
}

export function BlockView({ block }: { block: SiteBlock }) {
  const bg = resolveBackground(block.background_style);
  const banded = block.block_type === "section" || bg.className !== "" || bg.style !== undefined;
  if (!banded) return <Inner block={block} />;
  return (
    <div className={`-mx-5 rounded-none px-5 py-12 sm:mx-0 sm:rounded-3xl sm:px-10 ${bg.className}`} style={bg.style}>
      <Inner block={block} />
    </div>
  );
}
