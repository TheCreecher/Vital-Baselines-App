"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/components/cms/auth-provider";
import { BackgroundPicker, errorText, Field, Notice, primaryBtn, TextInput } from "@/components/cms/editor/fields";
import { LoadError, LoadingLine } from "@/components/cms/load-error";
import { useRelease } from "@/components/cms/release-provider";
import { saveReleaseConfig } from "@/lib/cms-api";
import type { ReleaseConfig } from "@/lib/cms-types";
import { cleanBackground } from "@/lib/backgrounds";
import { CHANNELS } from "@/lib/release-defaults";
import { sanitizeUrl } from "@/lib/webCmsGuardrails";

function imageUrl(raw: string, name: string) {
  const url = sanitizeUrl(raw);
  if (url.startsWith("mailto:") || url.startsWith("#")) throw new Error(`${name} must be an https:// URL or a /path.`);
  return url;
}

export function ReleasePanel() {
  const { user } = useAuth();
  const release = useRelease();
  const [draft, setDraft] = useState<ReleaseConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (release.state.status === "ready") setDraft(release.state.data);
  }, [release.state]);

  if (release.state.status === "loading" && !draft) return <LoadingLine label="Loading release settings…" />;
  if (release.state.status === "error" && !draft) return <LoadError message={release.state.message} onRetry={release.reload} />;
  if (!draft) return null;

  const set = (k: keyof ReleaseConfig, v: string) => setDraft({ ...draft, [k]: v });

  const save = async () => {
    if (!user) return;
    setBusy(true);
    setMsg(null);
    try {
      const version = draft.release_version.trim();
      if (!version) throw new Error("Enter the newest version, like v0.13.0-alpha.");
      const clean: Partial<ReleaseConfig> = {
        release_version: version,
        brand_logo_url: imageUrl(draft.brand_logo_url, "The brand logo"),
        brand_logo_alt: draft.brand_logo_alt.trim() || "Vital Baselines",
        footer_logo_url: imageUrl(draft.footer_logo_url, "The footer logo"),
        global_background_style: cleanBackground(draft.global_background_style),
      };
      for (const c of CHANNELS) {
        clean[c.urlKey] = sanitizeUrl(String(draft[c.urlKey] ?? "")) as never;
        clean[c.labelKey] = (String(draft[c.labelKey] ?? "").trim() || c.name) as never;
      }
      const saved = await saveReleaseConfig(clean, user.id);
      release.replace(saved);
      setDraft(saved);
      setMsg({ tone: "ok", text: "Saved. The site and the /go links use these now." });
    } catch (e) {
      setMsg({ tone: "error", text: errorText(e, "Couldn't save.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-semibold">Release</h2>
        <Field label="Newest version" hint="Shown in the version badges across the site.">
          <TextInput value={draft.release_version} onChange={(v) => set("release_version", v)} placeholder="v0.13.0-alpha" />
        </Field>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-semibold">Download links</h2>
        <p className="text-sm text-muted-foreground">
          Each one is served at its /go address, so links you&apos;ve already shared keep working when the file changes. A blank URL hides that button. Android alpha falls back to the last .apk on GitHub Releases.
        </p>
        {CHANNELS.map((c) => (
          <div key={c.channel} className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
            <Field label={`${c.name} label`}>
              <TextInput value={String(draft[c.labelKey] ?? "")} onChange={(v) => set(c.labelKey, v)} />
            </Field>
            <Field label={`${c.name} URL`} hint={`/go/${c.channel}`}>
              <TextInput value={String(draft[c.urlKey] ?? "")} onChange={(v) => set(c.urlKey, v)} placeholder="https://…" />
            </Field>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-semibold">Brand</h2>
        <Field label="Header logo URL" hint="Blank uses the VB mark.">
          <TextInput value={draft.brand_logo_url} onChange={(v) => set("brand_logo_url", v)} placeholder="https://… or /vb-mark-dark.png" />
        </Field>
        <Field label="Logo alt text">
          <TextInput value={draft.brand_logo_alt} onChange={(v) => set("brand_logo_alt", v)} />
        </Field>
        <Field label="Footer logo URL" hint="Blank uses the header logo.">
          <TextInput value={draft.footer_logo_url} onChange={(v) => set("footer_logo_url", v)} />
        </Field>
        <Field label="Site background">
          <BackgroundPicker value={draft.global_background_style} onChange={(v) => set("global_background_style", v)} />
        </Field>
      </section>

      <button type="button" className={`${primaryBtn} w-fit`} onClick={() => void save()} disabled={busy}>
        {busy ? "Saving…" : "Save release & brand"}
      </button>
    </div>
  );
}
