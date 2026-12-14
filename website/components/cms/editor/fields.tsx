"use client";

import type { ReactNode } from "react";

import { BACKGROUND_PRESETS, isPreset } from "@/lib/backgrounds";

export const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";
export const primaryBtn = "rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60";
export const ghostBtn = "rounded-lg border border-border px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-background disabled:opacity-50";
export const dangerBtn = "rounded-lg border border-red-500/60 px-3 py-1.5 text-sm font-semibold text-red-500 transition-colors hover:bg-red-500/10 disabled:opacity-50";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
      {hint ? <span className="text-xs font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

export function TextInput({ value, onChange, placeholder, type = "text" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
}

export function TextArea({ value, onChange, rows = 4 }: { value: string; onChange: (v: string) => void; rows?: number }) {
  return <textarea value={value} rows={rows} onChange={(e) => onChange(e.target.value)} className={`${inputClass} leading-relaxed`} />;
}

/** A background preset picker with an "Image URL" option. */
export function BackgroundPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const custom = !isPreset(value);
  return (
    <div className="flex flex-col gap-2">
      <select value={custom ? "__image" : value} onChange={(e) => onChange(e.target.value === "__image" ? "https://" : e.target.value)} className={inputClass}>
        {BACKGROUND_PRESETS.map((p) => (
          <option key={p.key} value={p.key}>
            {p.label}
          </option>
        ))}
        <option value="__image">Image URL…</option>
      </select>
      {custom ? <TextInput value={value} onChange={onChange} placeholder="https://… or /images/…" /> : null}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "ok" | "error"; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg px-3 py-2 text-sm ${tone === "error" ? "bg-red-500/10 text-red-500" : "bg-primary/10 text-primary"}`}>
      {children}
    </p>
  );
}

export function errorText(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

/** Native confirm for destructive actions; the delete only runs on OK. */
export function confirmDestructive(what: string) {
  return window.confirm(`Delete ${what}? This can't be undone.`);
}
