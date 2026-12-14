"use client";

import type { ReactNode } from "react";

import { AuthProvider } from "@/components/cms/auth-provider";
import { ReleaseProvider, useRelease } from "@/components/cms/release-provider";
import { resolveBackground } from "@/lib/backgrounds";

function Backdrop({ children }: { children: ReactNode }) {
  const { config } = useRelease();
  const bg = resolveBackground(config.global_background_style);
  return (
    <div className={`min-h-screen ${bg.className}`} style={bg.style}>
      {children}
    </div>
  );
}

/** Web-only providers: Supabase auth (background check) and live release config. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ReleaseProvider>
        <Backdrop>{children}</Backdrop>
      </ReleaseProvider>
    </AuthProvider>
  );
}
