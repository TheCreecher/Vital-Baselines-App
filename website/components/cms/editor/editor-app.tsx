"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/cms/auth-provider";
import { BlocksPanel } from "@/components/cms/editor/blocks-panel";
import { ghostBtn } from "@/components/cms/editor/fields";
import { PagesPanel } from "@/components/cms/editor/pages-panel";
import { ReleasePanel } from "@/components/cms/editor/release-panel";
import { LoadError, LoadingLine } from "@/components/cms/load-error";
import { fetchPages } from "@/lib/cms-api";
import type { LoadState, SitePage } from "@/lib/cms-types";

const TABS = [
  { key: "pages", label: "Pages" },
  { key: "blocks", label: "Blocks" },
  { key: "release", label: "Release & brand" },
] as const;

type Tab = (typeof TABS)[number]["key"];

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col justify-center gap-4 px-5 py-16">
      <h1 className="font-display text-3xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

function Workspace() {
  const auth = useAuth();
  const [tab, setTab] = useState<Tab>("pages");
  const [pages, setPages] = useState<LoadState<SitePage[]>>({ status: "loading" });

  const loadPages = () => {
    setPages({ status: "loading" });
    fetchPages()
      .then((data) => setPages({ status: "ready", data }))
      .catch((e: unknown) => setPages({ status: "error", message: e instanceof Error ? e.message : "Couldn't load pages." }));
  };

  useEffect(loadPages, []);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Site editor</span>
          <h1 className="font-display text-3xl font-bold">Edit the website</h1>
          <p className="text-sm text-muted-foreground">
            {auth.user?.email}
            {auth.roleLabel ? ` · ${auth.roleLabel}` : ""}. Changes here touch the website only, never the app.
          </p>
        </div>
        <button type="button" className={ghostBtn} onClick={() => void auth.signOut()}>
          Sign out
        </button>
      </div>
      <div role="tablist" className="flex w-fit gap-1 rounded-full border border-border bg-card p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "pages" ? <PagesPanel pages={pages} reload={loadPages} onChanged={loadPages} /> : null}
      {tab === "blocks" ? <BlocksPanel pages={pages} /> : null}
      {tab === "release" ? <ReleasePanel /> : null}
    </div>
  );
}

/** Edit controls exist only inside this gate: owner, it and developer, confirmed by can_manage_site_content(). */
export function EditorApp() {
  const auth = useAuth();
  if (auth.status === "checking") {
    return (
      <Gate title="Site editor">
        <LoadingLine label="Checking your session…" />
      </Gate>
    );
  }
  if (auth.status === "signed-out") {
    return (
      <Gate title="Sign in to edit">
        <p className="text-muted-foreground">The site editor is for the Vital Baselines team.</p>
        <Link href="/login/" className="w-fit rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
          Team sign in
        </Link>
      </Gate>
    );
  }
  if (auth.accessLoading) {
    return (
      <Gate title="Site editor">
        <LoadingLine label="Checking editor access…" />
      </Gate>
    );
  }
  if (auth.accessError) {
    return (
      <Gate title="Couldn't check access">
        <LoadError message={auth.accessError} onRetry={auth.retryAccess} />
      </Gate>
    );
  }
  if (!auth.canManage) {
    return (
      <Gate title="No editor access">
        <p className="text-muted-foreground">This account can&apos;t edit the website. Owners, IT and developers can.</p>
        <button type="button" className={`${ghostBtn} w-fit`} onClick={() => void auth.signOut()}>
          Sign out
        </button>
      </Gate>
    );
  }
  return <Workspace />;
}
