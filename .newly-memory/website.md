---
name: website
description: vitalbaselines.com site structure, emails, newsletter and wording rules
metadata:
  type: project
---

Website (website/, Next.js static export) has routes /, /alpha, /support, /privacy. Dark tokens by default, light via prefers-color-scheme (crimson #C81E4A). Shared copy (emails, APP_LOCK sentence, nav) lives in website/lib/copy.ts.
Alpha is Android .apk by email request (support@vitalbaselines.com, subject "Alpha access request"); no store badges and no hosted .apk link yet. Newsletter is the Buttondown form "vitalbaselines" plus newsletter@vitalbaselines.com.
**Why:** the user specified the overhaul (Dec 8, 2026).
**How to apply:** use only record/organize/chart/prepare wording, and never "detect", "predict", "improve your health" or "insights". Keep the App lock sentence verbatim.


Update 2026-12-08: the alpha is now a direct download with no email gate. The link is APK_URL in website/lib/copy.ts, a GitHub release (v0.5.2-alpha). support@ is only for bug reports, feature suggestions and questions. The app shows its version from src/lib/app-version.ts (APP_VERSION); app.json stays 1.0.0 to keep the shared preview binary.
