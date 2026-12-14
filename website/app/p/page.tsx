import type { Metadata } from "next";
import { Suspense } from "react";

import { CustomPage } from "@/components/cms/custom-page";
import { LoadingLine } from "@/components/cms/load-error";

export const metadata: Metadata = { title: "Vital Baselines" };

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-20"><LoadingLine label="Loading page…" /></div>}>
      <CustomPage />
    </Suspense>
  );
}
