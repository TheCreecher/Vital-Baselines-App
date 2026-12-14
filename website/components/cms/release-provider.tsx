"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { fetchReleaseConfig } from "@/lib/cms-api";
import type { LoadState, ReleaseConfig } from "@/lib/cms-types";
import { RELEASE_FALLBACK } from "@/lib/release-defaults";

interface ReleaseValue {
  /** The live row once loaded; the code fallback until then (or when the row is missing). */
  config: ReleaseConfig;
  state: LoadState<ReleaseConfig>;
  reload: () => void;
  replace: (next: ReleaseConfig) => void;
}

const ReleaseContext = createContext<ReleaseValue | null>(null);

export function useRelease(): ReleaseValue {
  const v = useContext(ReleaseContext);
  if (!v) throw new Error("useRelease must be used inside ReleaseProvider");
  return v;
}

export function ReleaseProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LoadState<ReleaseConfig>>({ status: "loading" });

  const load = () => {
    setState({ status: "loading" });
    fetchReleaseConfig()
      .then((row) => setState({ status: "ready", data: row ? { ...RELEASE_FALLBACK, ...row } : RELEASE_FALLBACK }))
      .catch((e: unknown) => setState({ status: "error", message: e instanceof Error ? e.message : "Couldn't load release links." }));
  };

  useEffect(load, []);

  const config = state.status === "ready" ? state.data : RELEASE_FALLBACK;
  return (
    <ReleaseContext.Provider value={{ config, state, reload: load, replace: (next) => setState({ status: "ready", data: next }) }}>
      {children}
    </ReleaseContext.Provider>
  );
}
