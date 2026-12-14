import type { Metadata } from "next";

import { LoginForm } from "@/components/cms/login-form";

export const metadata: Metadata = { title: "Team sign in", robots: { index: false } };

export default function LoginPage() {
  return <LoginForm />;
}
