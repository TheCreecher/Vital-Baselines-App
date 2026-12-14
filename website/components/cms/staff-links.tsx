"use client";

import Link from "next/link";

import { useAuth } from "@/components/cms/auth-provider";

/** Header pill shown only to owner / it / developer accounts. */
export function EditSitePill() {
  const { canManage } = useAuth();
  if (!canManage) return null;
  return (
    <Link href="/editor/" className="block rounded-full border border-primary/60 px-2.5 py-1.5 font-semibold text-primary transition-colors hover:bg-primary/10 sm:px-3.5">
      Edit site
    </Link>
  );
}

/** Footer link: sign in for the team, or the account state once signed in. */
export function StaffFooterLink() {
  const { status, canManage } = useAuth();
  if (status === "signed-in") {
    return (
      <Link href={canManage ? "/editor/" : "/login/"} className="w-fit text-muted-foreground hover:text-foreground">
        {canManage ? "Site editor" : "Your account"}
      </Link>
    );
  }
  return (
    <Link href="/login/" className="w-fit text-muted-foreground hover:text-foreground">
      Team sign in
    </Link>
  );
}
