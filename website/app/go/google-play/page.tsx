import type { Metadata } from "next";

import { GoRedirect } from "@/components/cms/go-redirect";

export const metadata: Metadata = { title: "Google Play download", robots: { index: false } };

export default function Page() {
  return <GoRedirect channel="google-play" />;
}
