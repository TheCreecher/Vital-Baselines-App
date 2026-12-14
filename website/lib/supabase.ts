import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Public client config (project URL + anon key). Row Level Security decides what each visitor can read or change.
export const SUPABASE_URL = "https://pssaffcnkhjrvnvbrnwj.supabase.co";
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBzc2FmZmNua2hqcnZudmJybndqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxOTg0NjEsImV4cCI6MjExMjc3NDQ2MX0.0G-FTL0xaWsuiWUamKpAnN6kx_ZW6pWhktgadXtRKpY";

const STORAGE_KEY = "vb-web-auth";

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (client) return client;
  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: typeof window !== "undefined",
      autoRefreshToken: typeof window !== "undefined",
      detectSessionInUrl: typeof window !== "undefined",
      storageKey: STORAGE_KEY,
    },
  });
  return client;
}

/** Drops a stored session that could not be confirmed in time, so the next visit starts clean. */
export async function clearStaleSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  await supabase().auth.signOut({ scope: "local" });
}
