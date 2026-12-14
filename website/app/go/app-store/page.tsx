import type { Metadata } from "next";

import { GoRedirect } from "@/components/cms/go-redirect";

export const metadata: Metadata = { title: "App Store download", robots: { index: false } };

export default function Page() {
  return <GoRedirect channel="app-store" />;
}
