---
name: website
description: "vitalbaselines.com site structure, emails, newsletter and wording rules"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-14T04:02:53.854Z
---

Website (website/, Next.js static export) has routes /, /alpha, /support, /privacy. Dark tokens by default, light via prefers-color-scheme (crimson #C81E4A). Shared copy (emails, APP_LOCK sentence, nav) lives in website/lib/copy.ts.
Alpha is Android .apk by email request (support@vitalbaselines.com, subject "Alpha access request"); no store badges and no hosted .apk link yet. Newsletter is the Buttondown form "vitalbaselines" plus newsletter@vitalbaselines.com.
**Why:** the user specified the overhaul (Dec 8, 2026).
**How to apply:** use only record/organize/chart/prepare wording, and never "detect", "predict", "improve your health" or "insights". Keep the App lock sentence verbatim.


Update 2026-12-08: the alpha is now a direct download with no email gate. The link is APK_URL in website/lib/copy.ts, a GitHub release (v0.5.2-alpha). support@ is only for bug reports, feature suggestions and questions. The app shows its version from src/lib/app-version.ts (APP_VERSION).

Update 2026-12-10 (v0.5.5-alpha): app.json and package.json are 0.5.5 at the user's request. The website light theme is teal #0E7490 / violet #7C3AED on cream (crimson is gone). copy.ts has APK_VERSION (the shown build, v0.5.5-alpha) and DOWNLOAD_VERSION (the newest .apk actually on GitHub, still v0.5.2-alpha); set DOWNLOAD_VERSION to match once the v0.5.5 release is uploaded. The home page has an "Example data" strip of real app screenshots (website/public/screens/*-dark/-light.webp, taken from Settings › Sample data rows), switched by prefers-color-scheme.
Update 2026-12-13: APK_VERSION is v0.8.0-alpha; DOWNLOAD_VERSION unchanged until the v0.8.0 .apk is uploaded. The privacy page does not yet mention ML Kit metrics on Android.
Update 2026-12-14 (v0.10.3 web CMS): the website reads live content from Supabase (project pssaffcnkhjrvnvbrnwj) tables site_pages, site_blocks and site_release_config. Code defaults are fallbacks only: never overwrite rows, and never seed with ON CONFLICT DO UPDATE. /login and /editor let owner/it/developer (can_manage_site_content()) edit pages, blocks (header/text/button/media/section) and release config (logos, global background, the four store/alpha links). Custom pages are at /p/?slug=. /go/{android-alpha,ios-alpha,google-play,app-store} redirect to the saved links, with android-alpha falling back to APK_URL. Guardrails are in website/lib/webCmsGuardrails.ts (the user's exact code). Every query has a 15 s timeout with Retry, and the session check is non-blocking. The migration is supabase/migrations/20261214120000_site_cms_media_backgrounds.sql. APK_VERSION is v0.10.3-alpha, DOWNLOAD_VERSION is still v0.5.2-alpha. The privacy page has a "This website" section. The home page has a changelog and a Nutrition screenshot (from an empty v0.10.3 app). The Dashboard, Medical and Reports screenshots are still the older example-data shots, and there is no real light Nutrition shot.
**Hard boundary from the user:** the CMS and login are web only. Never add Supabase, auth or CMS code to the mobile app (src/, app.json, package.json); it stays local-first.
Update 2026-12-14: DOWNLOAD_VERSION is v0.10.3-alpha and APK_URL is the exact GitHub file link (VitalBaselines_v0.10.3-alpha.apk). The /alpha page and nav are labeled "Get the App" (route path kept). Timing in copy.ts: IOS_TIMING (iOS .ipa late Dec 2026 to Jan 2027) and STORES_TIMING (Play/App Store alpha Jan to Feb 2027), shown in ReleaseStatusList, AlphaStatusCard and the /alpha intro. The changelog (components/site/changelog.tsx) lists v0.5.5 through v0.10.3 as collapsible cards.
Update 2026-12-13 (v0.8.1): APK_VERSION is v0.8.1-alpha. The privacy page now says the app sends no usage analytics (Newly analytics off since v0.8.1) and discloses the ML Kit metrics on Android, using the same wording as the app's Scan label screen.

Update 2026-12-25 (v0.12.0-alpha): APK_VERSION and DOWNLOAD_VERSION are v0.12.0-alpha; APK_URL still points at the v0.10.3-alpha GitHub release file until a matching v0.12.0-alpha asset is uploaded. Changelog has a v0.12.0-alpha entry (Medical and labs, organized as printed).
