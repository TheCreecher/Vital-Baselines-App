import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import { pairFor } from "@/lib/fonts";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteShell } from "@/components/cms/site-shell";

const description =
  "Private, offline health baselines on your phone. Log vitals, nutrition, hydration, labs and vision exams by hand, see your trends, and export a clean PDF report. No account. No cloud.";

export const metadata: Metadata = {
  title: {
    default: "Vital Baselines: your health numbers, kept on your phone",
    template: "%s · Vital Baselines",
  },
  description,
  openGraph: {
    title: "Vital Baselines",
    description,
    type: "website",
    siteName: "Vital Baselines",
  },
  twitter: {
    card: "summary",
    title: "Vital Baselines",
    description,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={pairFor("bold")}>
      <body className="font-body min-h-screen antialiased">
        <SiteShell>
          <SiteHeader />
          <main>{children}</main>
          <SiteFooter />
        </SiteShell>
      </body>
    </html>
  );
}
