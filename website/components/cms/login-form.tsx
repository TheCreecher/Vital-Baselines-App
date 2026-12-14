"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useAuth } from "@/components/cms/auth-provider";
import { LoadError, LoadingLine } from "@/components/cms/load-error";

const input = "w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-primary";

export function LoginForm() {
  const auth = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await auth.signIn(email, password);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign in.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center gap-6 px-5 py-16">
      <div className="flex flex-col gap-2">
        <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Team only</span>
        <h1 className="font-display text-4xl font-bold">Sign in</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For the people who edit this website. The Vital Baselines app has no accounts and never signs in.
        </p>
      </div>

      {auth.status === "checking" ? <LoadingLine label="Checking for an existing session…" /> : null}

      {auth.status === "signed-in" ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
          <p className="text-sm">
            Signed in as <span className="font-semibold">{auth.user?.email}</span>
            {auth.roleLabel ? <span className="text-muted-foreground"> · {auth.roleLabel}</span> : null}
          </p>
          {auth.accessLoading ? <LoadingLine label="Checking editor access…" /> : null}
          {auth.accessError ? <LoadError compact message={auth.accessError} onRetry={auth.retryAccess} /> : null}
          {!auth.accessLoading && !auth.accessError && !auth.canManage ? (
            <p className="text-sm text-muted-foreground">This account can&apos;t edit the website. Owners, IT and developers can.</p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            {auth.canManage ? (
              <button type="button" onClick={() => router.push("/editor/")} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
                Open the site editor
              </button>
            ) : null}
            <button type="button" onClick={() => void auth.signOut()} className="rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-background">
              Sign out
            </button>
          </div>
        </div>
      ) : null}

      {auth.status === "signed-out" ? (
        <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Password
            <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </label>
          {error ? <p role="alert" className="text-sm text-amber-500">{error}</p> : null}
          <button type="submit" disabled={busy} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      ) : null}

      <Link href="/" className="w-fit text-sm text-muted-foreground hover:text-foreground">
        ← Back to the site
      </Link>
    </div>
  );
}
