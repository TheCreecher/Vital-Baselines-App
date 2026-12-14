export type BlockType = "header" | "text" | "button" | "media" | "section";
export type ButtonTarget = "_self" | "_blank";

export interface SitePage {
  id: string;
  slug: string;
  title: string;
  meta_description: string;
  background_style: string;
  is_published: boolean;
  sort_order: number;
  updated_at: string;
}

export interface SiteBlock {
  id: string;
  page_slug: string;
  block_key: string;
  block_type: BlockType;
  heading: string;
  body_text: string;
  button_label: string;
  button_url: string;
  button_target: ButtonTarget;
  media_url: string;
  media_alt: string;
  background_style: string;
  sort_order: number;
  updated_at: string;
}

export interface ReleaseConfig {
  release_version: string;
  brand_logo_url: string;
  brand_logo_alt: string;
  footer_logo_url: string;
  global_background_style: string;
  android_alpha_label: string;
  android_alpha_url: string;
  ios_alpha_label: string;
  ios_alpha_url: string;
  google_play_label: string;
  google_play_url: string;
  app_store_label: string;
  app_store_url: string;
  updated_at?: string;
}

export type ReleaseChannel = "android-alpha" | "ios-alpha" | "google-play" | "app-store";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error"; message: string };
