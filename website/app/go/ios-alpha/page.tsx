import type { Metadata } from "next";

import { GoRedirect } from "@/components/cms/go-redirect";

export const metadata: Metadata = { title: "iOS alpha download", robots: { index: false } };

export default function Page() {
  return <GoRedirect channel="ios-alpha" />;
}
