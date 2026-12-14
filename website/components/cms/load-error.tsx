"use client";

import { RotateCw, TriangleAlert } from "lucide-react";

export function LoadError({ message, onRetry, compact = false }: { message: string; onRetry: () => void; compact?: boolean }) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/50 bg-amber-500/10 text-sm ${compact ? "px-3 py-2" : "px-4 py-3"}`}>
      <TriangleAlert className="h-4 w-4 shrink-0 text-amber-500" aria-hidden />
      <span className="min-w-0 flex-1 text-foreground/90">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 font-semibold transition-colors hover:bg-card">
        <RotateCw className="h-3.5 w-3.5" aria-hidden /> Retry
      </button>
    </div>
  );
}

export function LoadingLine({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground" aria-live="polite">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" /> {label}
    </div>
  );
}
