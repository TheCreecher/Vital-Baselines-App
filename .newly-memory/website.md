---
name: website
description: "vitalbaselines.com site structure, emails, newsletter and wording rules"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-10T21:58:25.373Z
---

Website (website/, Next.js static export) has routes /, /alpha, /support, /privacy. Dark tokens by default, light via prefers-color-scheme (crimson #C81E4A). Shared copy (emails, APP_LOCK sentence, nav) lives in website/lib/copy.ts.
Alpha is Android .apk by email request (support@vitalbaselines.com, subject "Alpha access request"); no store badges and no hosted .apk link yet. Newsletter is the Buttondown form "vitalbaselines" plus newsletter@vitalbaselines.com.
**Why:** the user specified the overhaul (Dec 8, 2026).
**How to apply:** use only record/organize/chart/prepare wording, and never "detect", "predict", "improve your health" or "insights". Keep the App lock sentence verbatim.


Update 2026-12-08: the alpha is now a direct download with no email gate. The link is APK_URL in website/lib/copy.ts, a GitHub release (v0.5.2-alpha). support@ is only for bug reports, feature suggestions and questions. The app shows its version from src/lib/app-version.ts (APP_VERSION).

Update 2026-12-10 (v0.5.5-alpha): app.json and package.json are 0.5.5 at the user's request. The website light theme is teal #0E7490 / violet #7C3AED on cream (crimson is gone). copy.ts has APK_VERSION (the shown build, v0.5.5-alpha) and DOWNLOAD_VERSION (the newest .apk actually on GitHub, still v0.5.2-alpha); set DOWNLOAD_VERSION to match once the v0.5.5 release is uploaded. The home page has an "Example data" strip of real app screenshots (website/public/screens/*-dark/-light.webp, taken from Settings › Sample data rows), switched by prefers-color-scheme.
Update 2026-12-13: APK_VERSION is v0.8.0-alpha; DOWNLOAD_VERSION unchanged until the v0.8.0 .apk is uploaded. The privacy page does not yet mention ML Kit metrics on Android.
Update 2026-12-13 (v0.8.1): APK_VERSION is v0.8.1-alpha. The privacy page now says the app sends no usage analytics (Newly analytics off since v0.8.1) and discloses the ML Kit metrics on Android, using the same wording as the app's Scan label screen.
