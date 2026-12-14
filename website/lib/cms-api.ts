import type { ReleaseConfig, SiteBlock, SitePage } from "@/lib/cms-types";
import { supabase } from "@/lib/supabase";
import { withTimeout } from "@/lib/webCmsGuardrails";

/** Every Supabase query and mutation on the website is capped at 15 seconds. */
export const QUERY_TIMEOUT_MS = 15000;

interface Result<T> {
  data: T | null;
  error: { message: string } | null;
}

async function run<T>(builder: PromiseLike<Result<T>>, label: string): Promise<T> {
  const { data, error } = await withTimeout(builder, QUERY_TIMEOUT_MS, label);
  if (error) throw new Error(`${label} failed: ${error.message}`);
  return data as T;
}

const PAGE_COLS = "id, slug, title, meta_description, background_style, is_published, sort_order, updated_at";
const BLOCK_COLS =
  "id, page_slug, block_key, block_type, heading, body_text, button_label, button_url, button_target, media_url, media_alt, background_style, sort_order, updated_at";
const CONFIG_COLS =
  "release_version, brand_logo_url, brand_logo_alt, footer_logo_url, global_background_style, android_alpha_label, android_alpha_url, ios_alpha_label, ios_alpha_url, google_play_label, google_play_url, app_store_label, app_store_url, updated_at";

// ---------- Reads (RLS returns published content to visitors, everything to owner / it / developer) ----------

export function fetchReleaseConfig(): Promise<ReleaseConfig | null> {
  return run<ReleaseConfig | null>(supabase().from("site_release_config").select(CONFIG_COLS).eq("id", 1).maybeSingle(), "Loading release links");
}

export function fetchPage(slug: string): Promise<SitePage | null> {
  return run<SitePage | null>(supabase().from("site_pages").select(PAGE_COLS).eq("slug", slug).maybeSingle(), "Loading page");
}

export function fetchPages(): Promise<SitePage[]> {
  return run<SitePage[]>(supabase().from("site_pages").select(PAGE_COLS).order("sort_order").order("slug"), "Loading pages");
}

export function fetchBlocks(slug: string): Promise<SiteBlock[]> {
  return run<SiteBlock[]>(
    supabase().from("site_blocks").select(BLOCK_COLS).eq("page_slug", slug).order("sort_order").order("updated_at"),
    "Loading page content",
  );
}

export async function fetchCanManage(): Promise<boolean> {
  const value = await run<boolean>(supabase().rpc("can_manage_site_content"), "Checking editor access");
  return value === true;
}

export async function fetchOwnRole(userID: string): Promise<{ role: string; label: string } | null> {
  return run<{ role: string; label: string } | null>(
    supabase().from("user_roles").select("role, label").eq("user_id", userID).maybeSingle(),
    "Loading your role",
  );
}

// ---------- Mutations (RLS: can_manage_site_content() only) ----------

type PageInput = Pick<SitePage, "slug" | "title" | "meta_description" | "background_style" | "is_published" | "sort_order">;
type BlockInput = Omit<SiteBlock, "id" | "updated_at">;

const stamp = (userID: string) => ({ updated_by: userID, updated_at: new Date().toISOString() });

export function createPage(input: PageInput, userID: string) {
  return run<SitePage>(supabase().from("site_pages").insert({ ...input, ...stamp(userID) }).select(PAGE_COLS).single(), "Creating page");
}

export function updatePage(id: string, input: Partial<PageInput>, userID: string) {
  return run<SitePage>(supabase().from("site_pages").update({ ...input, ...stamp(userID) }).eq("id", id).select(PAGE_COLS).single(), "Saving page");
}

export function deletePage(id: string) {
  return run<null>(supabase().from("site_pages").delete().eq("id", id), "Deleting page");
}

export function createBlock(input: BlockInput, userID: string) {
  return run<SiteBlock>(supabase().from("site_blocks").insert({ ...input, ...stamp(userID) }).select(BLOCK_COLS).single(), "Adding block");
}

export function updateBlock(id: string, input: Partial<BlockInput>, userID: string) {
  return run<SiteBlock>(supabase().from("site_blocks").update({ ...input, ...stamp(userID) }).eq("id", id).select(BLOCK_COLS).single(), "Saving block");
}

export function deleteBlock(id: string) {
  return run<null>(supabase().from("site_blocks").delete().eq("id", id), "Deleting block");
}

/** Writes the new order one row at a time; only rows whose position changed are sent. */
export async function reorderBlocks(ordered: SiteBlock[], userID: string) {
  const changed = ordered.map((b, i) => ({ b, i })).filter(({ b, i }) => b.sort_order !== i);
  for (const { b, i } of changed) {
    await run<null>(supabase().from("site_blocks").update({ sort_order: i, ...stamp(userID) }).eq("id", b.id), "Reordering blocks");
  }
}

/** Updates the single config row. It never inserts defaults over an existing row. */
export async function saveReleaseConfig(input: Partial<ReleaseConfig>, userID: string) {
  const existing = await fetchReleaseConfig();
  const { updated_at: _ignored, ...fields } = input;
  if (existing) {
    return run<ReleaseConfig>(
      supabase().from("site_release_config").update({ ...fields, ...stamp(userID) }).eq("id", 1).select(CONFIG_COLS).single(),
      "Saving release links",
    );
  }
  return run<ReleaseConfig>(
    supabase().from("site_release_config").insert({ id: 1, ...fields, ...stamp(userID) }).select(CONFIG_COLS).single(),
    "Saving release links",
  );
}
