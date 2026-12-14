"use client";

import { useEffect, useState } from "react";

import { BlockView } from "@/components/cms/block-view";
import { LoadError } from "@/components/cms/load-error";
import { fetchBlocks } from "@/lib/cms-api";
import type { LoadState, SiteBlock } from "@/lib/cms-types";

/**
 * Published blocks the owner added to a built-in page. Renders nothing while loading or when
 * the page has no blocks, so the code-side page shows first and never waits on the database.
 */
export function CmsBlocks({ slug }: { slug: string }) {
  const [state, setState] = useState<LoadState<SiteBlock[]>>({ status: "loading" });

  const load = () => {
    setState({ status: "loading" });
    fetchBlocks(slug)
      .then((data) => setState({ status: "ready", data }))
      .catch((e: unknown) => setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't load this section." }));
  };

  useEffect(load, [slug]);

  if (state.status === "error") {
    return (
      <div className="mx-auto max-w-6xl px-5 py-6">
        <LoadError compact message={`Some page content couldn't load. ${state.message}`} onRetry={load} />
      </div>
    );
  }
  if (state.status === "loading" || state.data.length === 0) return null;
  return (
    <section className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-16 sm:py-20">
        {state.data.map((b) => (
          <BlockView key={b.id} block={b} />
        ))}
      </div>
    </section>
  );
}
