import type { Metadata } from "next";

import { EditorApp } from "@/components/cms/editor/editor-app";

export const metadata: Metadata = { title: "Site editor", robots: { index: false } };

export default function EditorPage() {
  return <EditorApp />;
}
