"use client";

import Link from "next/link";
import { useEffect } from "react";

import { LoadError, LoadingLine } from "@/components/cms/load-error";
import { useRelease } from "@/components/cms/release-provider";
import { APK_URL } from "@/lib/copy";
import type { ReleaseChannel } from "@/lib/cms-types";
import { CHANNELS, channelURL } from "@/lib/release-defaults";
import { sanitizeUrl } from "@/lib/webCmsGuardrails";

function safe(url: string): string {
  try {
    return sanitizeUrl(url);
  } catch {
    return "";
  }
}

export function GoRedirect({ channel }: { channel: ReleaseChannel }) {
  const { state, reload } = useRelease();
  const name = CHANNELS.find((c) => c.channel === channel)?.name ?? "Download";
  const target = state.status === "ready" ? safe(channelURL(state.data, channel)) : "";

  useEffect(() => {
    if (target) window.location.replace(target);
  }, [target]);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col justify-center gap-5 px-5 py-20">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">{name}</span>
      {state.status === "loading" ? <LoadingLine label="Finding the latest link…" /> : null}
      {state.status === "error" ? (
        <>
          <LoadError message={state.message} onRetry={reload} />
          {channel === "android-alpha" ? (
            <a href={APK_URL} className="w-fit font-medium text-primary hover:underline">
              Download the last published .apk instead
            </a>
          ) : null}
        </>
      ) : null}
      {target ? (
        <p className="text-muted-foreground">
          Taking you there now. If nothing happens,{" "}
          <a href={target} className="font-medium text-primary hover:underline">
            open the link
          </a>
          .
        </p>
      ) : null}
      {state.status === "ready" && !target ? (
        <>
          <h1 className="font-display text-3xl font-bold">Not available yet.</h1>
          <p className="leading-relaxed text-muted-foreground">
            There&apos;s no {name} link yet. See{" "}
            <Link href="/alpha" className="font-medium text-primary hover:underline">
              Get the Alpha
            </Link>{" "}
            for what you can install today.
          </p>
        </>
      ) : null}
    </div>
  );
}
