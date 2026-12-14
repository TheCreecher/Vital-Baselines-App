"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/cms/auth-provider";
import { BlockView } from "@/components/cms/block-view";
import { BackgroundPicker, confirmDestructive, dangerBtn, errorText, Field, ghostBtn, inputClass, Notice, primaryBtn, TextArea, TextInput } from "@/components/cms/editor/fields";
import { LoadError, LoadingLine } from "@/components/cms/load-error";
import { createBlock, deleteBlock, fetchBlocks, reorderBlocks, updateBlock } from "@/lib/cms-api";
import type { BlockType, ButtonTarget, LoadState, SiteBlock, SitePage } from "@/lib/cms-types";
import { cleanBackground } from "@/lib/backgrounds";
import { sanitizeUrl } from "@/lib/webCmsGuardrails";

const TYPES: { key: BlockType; label: string }[] = [
  { key: "header", label: "Header" },
  { key: "text", label: "Text" },
  { key: "button", label: "Button" },
  { key: "media", label: "Image" },
  { key: "section", label: "Section band" },
];

type Draft = Omit<SiteBlock, "id" | "updated_at" | "page_slug" | "block_key" | "sort_order">;

const emptyDraft = (type: BlockType = "text"): Draft => ({
  block_type: type,
  heading: "",
  body_text: "",
  button_label: "",
  button_url: "",
  button_target: "_self",
  media_url: "",
  media_alt: "",
  background_style: "",
});

const toDraft = (b: SiteBlock): Draft => ({
  block_type: b.block_type,
  heading: b.heading ?? "",
  body_text: b.body_text ?? "",
  button_label: b.button_label ?? "",
  button_url: b.button_url ?? "",
  button_target: b.button_target ?? "_self",
  media_url: b.media_url ?? "",
  media_alt: b.media_alt ?? "",
  background_style: b.background_style ?? "",
});

function validate(d: Draft): Draft {
  const out = { ...d, heading: d.heading.trim(), body_text: d.body_text.trim(), background_style: cleanBackground(d.background_style) };
  if (d.block_type === "button") {
    if (!d.button_label.trim()) throw new Error("A button needs a label.");
    const url = sanitizeUrl(d.button_url);
    if (!url) throw new Error("A button needs a URL.");
    return { ...out, button_label: d.button_label.trim(), button_url: url };
  }
  if (d.block_type === "media") {
    const url = sanitizeUrl(d.media_url);
    if (!url || url.startsWith("mailto:") || url.startsWith("#")) throw new Error("An image needs an https:// URL or a /path.");
    if (!d.media_alt.trim()) throw new Error("Describe the image in the alt text, for people using screen readers.");
    return { ...out, media_url: url, media_alt: d.media_alt.trim() };
  }
  if (!out.heading && !out.body_text) throw new Error("Add a heading or some text.");
  return out;
}

export function BlocksPanel({ pages }: { pages: LoadState<SitePage[]> }) {
  const { user } = useAuth();
  const list = pages.status === "ready" ? pages.data : [];
  const [slug, setSlug] = useState("");
  const [blocks, setBlocks] = useState<LoadState<SiteBlock[]>>({ status: "loading" });
  const [editing, setEditing] = useState<SiteBlock | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const active = slug || list[0]?.slug || "";

  const load = () => {
    if (!active) return;
    setBlocks({ status: "loading" });
    fetchBlocks(active)
      .then((data) => setBlocks({ status: "ready", data }))
      .catch((e: unknown) => setBlocks({ status: "error", message: errorText(e, "Couldn't load blocks.") }));
  };

  useEffect(load, [active]);

  if (pages.status !== "ready") return <p className="text-sm text-muted-foreground">Pages load first; blocks belong to a page.</p>;
  if (list.length === 0) return <p className="text-sm text-muted-foreground">Make a page first on the Pages tab.</p>;

  const rows = blocks.status === "ready" ? blocks.data : [];

  const open = (b: SiteBlock | "new") => {
    setEditing(b);
    setDraft(b === "new" ? emptyDraft() : toDraft(b));
    setMsg(null);
  };

  const save = async () => {
    if (!user || !editing) return;
    setBusy(true);
    setMsg(null);
    try {
      const clean = validate(draft);
      if (editing === "new") {
        await createBlock({ ...clean, page_slug: active, block_key: `${clean.block_type}-${Date.now().toString(36)}`, sort_order: rows.length }, user.id);
      } else {
        await updateBlock(editing.id, clean, user.id);
      }
      setEditing(null);
      setMsg({ tone: "ok", text: "Block saved." });
      load();
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't save the block.") });
    } finally {
      setBusy(false);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    if (!user) return;
    const next = [...rows];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setBusy(true);
    setMsg(null);
    try {
      await reorderBlocks(next, user.id);
      load();
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't reorder.") });
      load();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (b: SiteBlock) => {
    if (!confirmDestructive(`this ${b.block_type} block${b.heading ? ` “${b.heading}”` : ""}`)) return;
    setBusy(true);
    setMsg(null);
    try {
      await deleteBlock(b.id);
      if (editing !== "new" && editing?.id === b.id) setEditing(null);
      setMsg({ tone: "ok", text: "Block deleted." });
      load();
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't delete the block.") });
    } finally {
      setBusy(false);
    }
  };

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...draft, [k]: v });
  let preview: SiteBlock | null = null;
  try {
    preview = { ...validate(draft), id: "preview", page_slug: active, block_key: "preview", sort_order: 0, updated_at: "" };
  } catch {
    preview = null;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Page">
            <select value={active} onChange={(e) => { setSlug(e.target.value); setEditing(null); }} className={inputClass}>
              {list.map((p) => (
                <option key={p.id} value={p.slug}>
                  {p.slug} · {p.title}
                </option>
              ))}
            </select>
          </Field>
          <button type="button" className={primaryBtn} onClick={() => open("new")} disabled={busy}>
            Add block
          </button>
        </div>
        {blocks.status === "loading" ? <LoadingLine label="Loading blocks…" /> : null}
        {blocks.status === "error" ? <LoadError message={blocks.message} onRetry={load} /> : null}
        {blocks.status === "ready" && rows.length === 0 ? <p className="text-sm text-muted-foreground">No blocks on this page yet.</p> : null}
        {rows.map((b, i) => (
          <div key={b.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3">
            <div className="flex flex-col gap-1">
              <button type="button" aria-label="Move up" className={ghostBtn} onClick={() => void move(i, -1)} disabled={busy || i === 0}>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" aria-label="Move down" className={ghostBtn} onClick={() => void move(i, 1)} disabled={busy || i === rows.length - 1}>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-sub">{TYPES.find((t) => t.key === b.block_type)?.label ?? b.block_type}</span>
              <span className="truncate font-semibold">{b.heading || b.button_label || b.media_alt || b.body_text.slice(0, 60) || "(empty)"}</span>
              <div className="flex gap-2 pt-1">
                <button type="button" className={ghostBtn} onClick={() => open(b)} disabled={busy}>
                  Edit
                </button>
                <button type="button" className={dangerBtn} onClick={() => void remove(b)} disabled={busy}>
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
        {editing === null ? (
          <p className="text-sm text-muted-foreground">Pick a block to edit, or add one. Blocks show on the page only while the page is published.</p>
        ) : (
          <>
            <h3 className="font-display text-lg font-semibold">{editing === "new" ? "New block" : "Edit block"}</h3>
            <Field label="Type">
              <select value={draft.block_type} onChange={(e) => set("block_type", e.target.value as BlockType)} className={inputClass}>
                {TYPES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Heading">
              <TextInput value={draft.heading} onChange={(v) => set("heading", v)} />
            </Field>
            {draft.block_type !== "button" ? (
              <Field label={draft.block_type === "media" ? "Caption" : "Text"} hint="Plain text. A blank line starts a new paragraph.">
                <TextArea rows={draft.block_type === "media" ? 2 : 6} value={draft.body_text} onChange={(v) => set("body_text", v)} />
              </Field>
            ) : null}
            {draft.block_type === "button" ? (
              <>
                <Field label="Button label">
                  <TextInput value={draft.button_label} onChange={(v) => set("button_label", v)} />
                </Field>
                <Field label="Button URL" hint="A /path on this site, https://…, or mailto:. Download buttons can use /go/android-alpha and friends.">
                  <TextInput value={draft.button_url} onChange={(v) => set("button_url", v)} placeholder="/go/android-alpha" />
                </Field>
                <Field label="Opens in">
                  <select value={draft.button_target} onChange={(e) => set("button_target", e.target.value as ButtonTarget)} className={inputClass}>
                    <option value="_self">Same tab</option>
                    <option value="_blank">New tab</option>
                  </select>
                </Field>
              </>
            ) : null}
            {draft.block_type === "media" ? (
              <>
                <Field label="Image URL" hint="https://… or a /path on this site, such as /screens/dashboard-dark.webp">
                  <TextInput value={draft.media_url} onChange={(v) => set("media_url", v)} />
                </Field>
                <Field label="Alt text">
                  <TextInput value={draft.media_alt} onChange={(v) => set("media_alt", v)} />
                </Field>
              </>
            ) : null}
            <Field label="Background">
              <BackgroundPicker value={draft.background_style} onChange={(v) => set("background_style", v)} />
            </Field>
            <div className="flex gap-2">
              <button type="button" className={primaryBtn} onClick={() => void save()} disabled={busy}>
                {busy ? "Saving…" : "Save block"}
              </button>
              <button type="button" className={ghostBtn} onClick={() => setEditing(null)} disabled={busy}>
                Cancel
              </button>
            </div>
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-sub">Preview</span>
              {preview ? <BlockView block={preview} /> : <p className="text-sm text-muted-foreground">Fill in the required fields to see a preview.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
