"use client";

import type { User } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { fetchCanManage, fetchOwnRole, QUERY_TIMEOUT_MS } from "@/lib/cms-api";
import { clearStaleSession, supabase } from "@/lib/supabase";
import { getSessionWith8sTimeout, withTimeout } from "@/lib/webCmsGuardrails";

export const EDITOR_ROLES = ["owner", "it", "developer"] as const;

type Status = "checking" | "signed-out" | "signed-in";

interface AuthValue {
  status: Status;
  user: User | null;
  role: string | null;
  roleLabel: string;
  /** True only when the server's can_manage_site_content() agrees. */
  canManage: boolean;
  accessLoading: boolean;
  accessError: string | null;
  retryAccess: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

/**
 * Never blocks rendering: children render at once with status "checking", and the session
 * lookup runs in the background (8 s cap; a stale session is cleared rather than waited on).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [roleLabel, setRoleLabel] = useState("");
  const [canManage, setCanManage] = useState(false);
  const [accessLoading, setAccessLoading] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const accessRun = useRef(0);

  const loadAccess = async (u: User | null) => {
    const run = ++accessRun.current;
    setAccessError(null);
    if (!u) {
      setRole(null);
      setRoleLabel("");
      setCanManage(false);
      setAccessLoading(false);
      return;
    }
    setAccessLoading(true);
    try {
      const [own, allowed] = await Promise.all([fetchOwnRole(u.id), fetchCanManage()]);
      if (run !== accessRun.current) return;
      setRole(own?.role ?? null);
      setRoleLabel(own?.label ?? "");
      setCanManage(allowed && EDITOR_ROLES.includes((own?.role ?? "") as (typeof EDITOR_ROLES)[number]));
    } catch (e) {
      if (run !== accessRun.current) return;
      setCanManage(false);
      setAccessError(e instanceof Error ? e.message : "Couldn't check editor access.");
    } finally {
      if (run === accessRun.current) setAccessLoading(false);
    }
  };

  const applySession = (session: { user: User } | null) => {
    const u = session?.user ?? null;
    setUser(u);
    setStatus(u ? "signed-in" : "signed-out");
    void loadAccess(u);
  };

  useEffect(() => {
    let alive = true;
    const client = supabase();
    getSessionWith8sTimeout(() => client.auth.getSession(), clearStaleSession).then(({ data }) => {
      if (!alive) return;
      applySession((data.session as { user: User } | null) ?? null);
    });
    const { data: sub } = client.auth.onAuthStateChange((event, session) => {
      if (!alive || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
      applySession(session);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await withTimeout(
      supabase().auth.signInWithPassword({ email: email.trim(), password }),
      QUERY_TIMEOUT_MS,
      "Signing in",
    );
    if (error) throw new Error(error.message);
    applySession(data.session);
  };

  const signOut = async () => {
    await withTimeout(supabase().auth.signOut(), QUERY_TIMEOUT_MS, "Signing out").catch(() => clearStaleSession());
    applySession(null);
  };

  const value: AuthValue = {
    status,
    user,
    role,
    roleLabel,
    canManage,
    accessLoading,
    accessError,
    retryAccess: () => void loadAccess(user),
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
