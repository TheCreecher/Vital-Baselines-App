"use client";

import { useState } from "react";

import { useAuth } from "@/components/cms/auth-provider";
import { BackgroundPicker, confirmDestructive, dangerBtn, errorText, Field, ghostBtn, Notice, primaryBtn, TextArea, TextInput } from "@/components/cms/editor/fields";
import { LoadError, LoadingLine } from "@/components/cms/load-error";
import { createPage, deletePage, updatePage } from "@/lib/cms-api";
import type { LoadState, SitePage } from "@/lib/cms-types";
import { cleanBackground } from "@/lib/backgrounds";
import { normalizeSlug } from "@/lib/webCmsGuardrails";

export const BUILT_IN = ["/", "/alpha", "/support", "/privacy"];

export function publicHref(slug: string) {
  return BUILT_IN.includes(slug) ? (slug === "/" ? "/" : `${slug}/`) : `/p/?slug=${encodeURIComponent(slug)}`;
}

interface Draft {
  slug: string;
  title: string;
  meta_description: string;
  background_style: string;
  is_published: boolean;
  sort_order: string;
}

const empty: Draft = { slug: "", title: "", meta_description: "", background_style: "", is_published: false, sort_order: "0" };

const toDraft = (p: SitePage): Draft => ({
  slug: p.slug,
  title: p.title,
  meta_description: p.meta_description,
  background_style: p.background_style ?? "",
  is_published: p.is_published,
  sort_order: String(p.sort_order),
});

export function PagesPanel({ pages, reload, onChanged }: { pages: LoadState<SitePage[]>; reload: () => void; onChanged: () => void }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState<SitePage | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(empty);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const open = (p: SitePage | "new") => {
    setEditing(p);
    setDraft(p === "new" ? empty : toDraft(p));
    setMsg(null);
  };

  const save = async () => {
    if (!user || !editing) return;
    setBusy(true);
    setMsg(null);
    try {
      const slug = normalizeSlug(draft.slug);
      const title = draft.title.trim();
      if (!title) throw new Error("A page needs a title.");
      const input = {
        slug,
        title,
        meta_description: draft.meta_description.trim(),
        background_style: cleanBackground(draft.background_style),
        is_published: draft.is_published,
        sort_order: Number.parseInt(draft.sort_order, 10) || 0,
      };
      const saved = editing === "new" ? await createPage(input, user.id) : await updatePage(editing.id, input, user.id);
      setEditing(saved);
      setDraft(toDraft(saved));
      setMsg({ tone: "ok", text: `Saved ${saved.slug}.` });
      onChanged();
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't save the page.") });
    } finally {
      setBusy(false);
    }
  };

  const togglePublish = async (p: SitePage) => {
    if (!user) return;
    setBusy(true);
    setMsg(null);
    try {
      await updatePage(p.id, { is_published: !p.is_published }, user.id);
      setMsg({ tone: "ok", text: `${p.slug} is now ${p.is_published ? "unpublished" : "published"}.` });
      onChanged();
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't change publishing.") });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p: SitePage) => {
    if (!confirmDestructive(`the page ${p.slug} and all of its blocks`)) return;
    if (p.slug === "/" && window.prompt('This is the home page. Type DELETE to confirm.') !== "DELETE") return;
    setBusy(true);
    setMsg(null);
    try {
      await deletePage(p.id);
      if (editing !== "new" && editing?.id === p.id) setEditing(null);
      setMsg({ tone: "ok", text: `Deleted ${p.slug}.` });
      onChanged();
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't delete the page.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Pages</h2>
          <button type="button" className={primaryBtn} onClick={() => open("new")}>
            New page
          </button>
        </div>
        {pages.status === "loading" ? <LoadingLine label="Loading pages…" /> : null}
        {pages.status === "error" ? <LoadError message={pages.message} onRetry={reload} /> : null}
        {pages.status === "ready" && pages.data.length === 0 ? <p className="text-sm text-muted-foreground">No pages yet.</p> : null}
        {pages.status === "ready"
          ? pages.data.map((p) => (
              <div key={p.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm">{p.slug}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.is_published ? "bg-primary/15 text-primary" : "bg-border text-muted-foreground"}`}>
                    {p.is_published ? "Published" : "Draft"}
                  </span>
                  {BUILT_IN.includes(p.slug) ? <span className="text-[11px] text-muted-foreground">built-in page · blocks show below its content</span> : null}
                </div>
                <span className="font-semibold">{p.title}</span>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={ghostBtn} onClick={() => open(p)} disabled={busy}>
                    Edit
                  </button>
                  <button type="button" className={ghostBtn} onClick={() => void togglePublish(p)} disabled={busy}>
                    {p.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <a className={ghostBtn} href={publicHref(p.slug)} target="_blank" rel="noopener noreferrer">
                    View
                  </a>
                  <button type="button" className={dangerBtn} onClick={() => void remove(p)} disabled={busy}>
                    Delete
                  </button>
                </div>
              </div>
            ))
          : null}
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        {editing === null ? (
          <p className="text-sm text-muted-foreground">Pick a page to edit, or make a new one. Use /alpha, /support or /privacy as the slug to add blocks to those built-in pages.</p>
        ) : (
          <>
            <h3 className="font-display text-lg font-semibold">{editing === "new" ? "New page" : `Edit ${editing.slug}`}</h3>
            <Field label="Slug" hint={`Saved as ${normalizeSlug(draft.slug)}`}>
              <TextInput value={draft.slug} onChange={(v) => setDraft({ ...draft, slug: v })} placeholder="/about" />
            </Field>
            <Field label="Title">
              <TextInput value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
            </Field>
            <Field label="Meta description" hint="Shown in search results and link previews.">
              <TextArea rows={3} value={draft.meta_description} onChange={(v) => setDraft({ ...draft, meta_description: v })} />
            </Field>
            <Field label="Page background">
              <BackgroundPicker value={draft.background_style} onChange={(v) => setDraft({ ...draft, background_style: v })} />
            </Field>
            <Field label="Sort order">
              <TextInput type="number" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} />
            </Field>
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={draft.is_published} onChange={(e) => setDraft({ ...draft, is_published: e.target.checked })} />
              Published (visitors can see it)
            </label>
            <div className="flex gap-2">
              <button type="button" className={primaryBtn} onClick={() => void save()} disabled={busy}>
                {busy ? "Saving…" : "Save page"}
              </button>
              <button type="button" className={ghostBtn} onClick={() => setEditing(null)} disabled={busy}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
