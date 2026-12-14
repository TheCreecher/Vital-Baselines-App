"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { BlockView } from "@/components/cms/block-view";
import { LoadError, LoadingLine } from "@/components/cms/load-error";
import { fetchBlocks, fetchPage } from "@/lib/cms-api";
import type { LoadState, SiteBlock, SitePage } from "@/lib/cms-types";
import { resolveBackground } from "@/lib/backgrounds";
import { normalizeSlug } from "@/lib/webCmsGuardrails";

/** A page made in the site editor, read from site_pages + site_blocks. RLS only returns published pages to visitors. */
export function CustomPage() {
  const params = useSearchParams();
  const slug = normalizeSlug(params?.get("slug") ?? "");
  const [state, setState] = useState<LoadState<{ page: SitePage | null; blocks: SiteBlock[] }>>({ status: "loading" });

  const load = () => {
    setState({ status: "loading" });
    Promise.all([fetchPage(slug), fetchBlocks(slug)])
      .then(([page, blocks]) => setState({ status: "ready", data: { page, blocks } }))
      .catch((e: unknown) => setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't load this page." }));
  };

  useEffect(load, [slug]);

  useEffect(() => {
    if (state.status !== "ready" || !state.data.page) return;
    document.title = `${state.data.page.title} · Vital Baselines`;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && state.data.page.meta_description) meta.setAttribute("content", state.data.page.meta_description);
  }, [state]);

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-6xl px-5 py-20">
        <LoadingLine label="Loading page…" />
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="mx-auto max-w-3xl px-5 py-20">
        <LoadError message={state.message} onRetry={load} />
      </div>
    );
  }
  const { page, blocks } = state.data;
  if (!page) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col justify-center gap-4 px-5 py-16">
        <h1 className="font-display text-3xl font-bold">Page not found.</h1>
        <p className="text-muted-foreground">This page doesn&apos;t exist or isn&apos;t published.</p>
        <Link href="/" className="w-fit font-medium text-primary hover:underline">
          Go to the home page
        </Link>
      </div>
    );
  }
  const bg = resolveBackground(page.background_style);
  return (
    <div className={bg.className} style={bg.style}>
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-16 sm:py-24">
        <h1 className="font-display text-5xl font-bold tracking-tight sm:text-6xl">{page.title}</h1>
        {blocks.map((b) => (
          <BlockView key={b.id} block={b} />
        ))}
      </div>
    </div>
  );
}
