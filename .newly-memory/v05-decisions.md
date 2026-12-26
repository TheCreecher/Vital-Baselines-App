---
name: v05-decisions
description: "Confirmed v0.5/v0.5.1 choices - vision sheet on Medical, typed-phrase profile wipe, lab parser rules, hydration edit/warning, report layout, no store cycle"
metadata:
  node_type: memory
  type: project
  originSessionId: 794a0c52-793b-4dce-87f1-330fb4bd363f
  modified: 2026-12-12T21:15:29.678Z
---

- Vision exams live on the Medical tab (src/app/labs.tsx). Vision comfort stays in the General Health Quick Log.
- Deleting a profile permanently wipes all of that profile's data in every store (wipeProfile in src/features/profile/utils/wipe-profile.ts). Gated by a typed phrase (settings.deletePhrase, default DELETE, trimmed and case-insensitive) and then confirmDelete.
- The Carilion, CentraCare and Privia lab-name aliases were approved as listed. scripts/check-lab-aliases.ts and scripts/check-lab-parser.ts must pass.
- Phase 2 (done 2026-12-07): panel forms use core plus a collapsed Expanded section, never save blanks (untouched blanks keep old values, explicit clears remove them). Out-of-panel markers save as separate results in their home panel, linked by a shared reportID. Custom markers use cm_ keys. Lab panel pins and retake dates live in labs-store.
- Clinician Book (clinicians-store) and in-app-only reminders (reminders-store, kinds appointment/refill/lab_retake/prep/referral, due soon = 3 days) are on Medical. Reports has a "Before your visit" card. Reminders never send OS notifications; the notice text must stay.
- Phase 3 (done 2026-12-07): Log is five Quick Log pop-up forms (Daily, Full Body & Tailor Audit, Mental Health, General Health, Custom) in quick-log-sheet.tsx. Each saves only its own keys via saveDraft({keys, session: true}); sleep/wake ride along with the first save. The Daily form fields are per profile (log-store dailyForm, in wipeProfile), edited in setup step 4, in the profile sheet and in Settings, through the global DailyFormSheet. Hydration moved to Nutrition (hydration-card.tsx, saves the hydration section keys). DisclaimerFooter is on all five tabs. Sheet has keyboardRoom for buttons that sit below a text field.
- v0.5.1 (2026-12-07): the require cycle is gone. nutrition-store no longer imports selection-store; the callers of addCustomMicro (targets-sheet, metric-picker) switch the new micro on. Keep /tmp-style cycle checks at 0.
- v0.5.1 vision: the Medical row "Log a vision exam or new prescription" opens VisionExamSheet (src/features/exams/components/vision-exam-sheet.tsx) right there. Never route it to /log, because SECTION_HOME.vision sends it back.
- v0.5.1 lab PDF: two-column grids read left then right (findGutter in pdf-text.ts). healWords fixes split words before alias matching. On Privia reports, a cutoff or slider end never becomes the value, and neither does a later reading that already has a unit. Standalone dates fill the collection date. "Privia Medical Group" is its own lab name. Boilerplate, addresses and footers never become rows. "/100 WBC" is joined into a single unit.
- v0.5.1 hydration: fluids are stored in oz. An entry over 256 oz shows a non-blocking note (hydration-warning.tsx). Today's entries on the Hydration card can be tapped to edit in place (log-store updateEntry, no schema change), and delete goes through confirmDelete. Quick Log hasValues ignores ''.
- v0.5.1 PDF report: each h2 block is wrapped in a section (wrapSections) so content can't bleed between sections. Dates and numbers carry nowrap. KPI spans have line-height 1.5 so descenders aren't clipped (the "Avq" bug).

**Why:** The user confirmed these during v0.5 Phases 1-3.
**How to apply:** Any new per-profile store must be added to wipeProfile. Keep the typed phrase before confirmDelete. Re-run both check scripts after any parser or catalog change.

- Nutrition Phase 1 (2026-12-12): SCHEMA_VERSION 4. The nutrition persist version is 1 (migrateNutrition fills createdAt/updatedAt/source and keeps every meal). Total fiber is stored as fiberTotal. The shared net-carb rule (netCarbRule; default: subtract fiber, sugar alcohols by type, erythritol/allulose 100% and others 50%, and an untyped legacy total counts at the others rate) is edited in net-carb-sheet and read by Dashboard, Charts and Reports. Primary/Secondary/Hidden tiers live per profile (tiers[pid]); Hidden means not in the selection. Ceilings are a rose bar with the "Over the ceiling you set by X" wording. The DaySwitcher plus Today/Yesterday chips appear on Nutrition and in the meal sheets. Quick log saves source 'quick' with a 'rough' flag. Repeat recent shows the last 10 distinct meals. A saved meal can be renamed and logged with a serving multiplier (source 'repeat'). Reports columns were left as they were, at the user's request.
- Nutrition Phase 2 (2026-12-12): Quick Paste runs fully on the device, in src/features/nutrition/utils/parse/ (normalize, units, aliases, parse-text, serving, parse-result). scripts/check-nutrition-parser.ts (157 checks, 7 formats) must pass after any parser or catalog change. Behavior:
  - "Add a meal" opens the Add food menu (add-menu-sheet). Scan label and From recipe are "Coming soon". PasteReviewSheet takes source 'ocr' as the Phase 4 hook, and "Add to recipe" is disabled until Phase 3.
  - The review freezes the alias index when it opens. Derived rows are shown but never stored. %DV-only rows are recorded only after an FDA convert tap.
  - Meals save source 'paste', serving.base at 1x and flags.
  - Save as preset stores the 1x values through addSaved, which replaces an existing preset with the same name.
  - Map to… "Remember" saves to pasteAliases[pid] (included in wipeProfile) and applies from the next paste.
  - A unit glued to the next capitalized word ("3gProtein") is split.
- Nutrition Phase 3 (2026-12-12): the Cookbook (cookbook-screen) and Meal planner (planner-screen) are full-screen overlays mounted in _layout.tsx and opened through nutrition-ui-store (openCookbook({forLog, ingredient}), openPlanner({recipeID, servings})). Recipes and plans are new arrays in nutrition-store (persist version 2), counted in restore as "Recipes" and "Planned meals", and filtered by wipeProfile. Behavior:
  - Plans are never meals. Every total, ceiling, fasting timer, Dashboard, Charts and Reports reads only `meals`. logPlan creates a real meal (source 'recipe' or 'plan'), sets the plan to logged and links the two.
  - Recipe ingredients can come from manual entry, Quick Paste (the review's ingredient mode), a preset or the Scan label hook (Coming soon). Per serving = total / yield, using the shared net-carb math.
  - The recipe log sheet defaults to slotForNow: the slot whose usual time passed most recently.
  - "Remembered paste aliases" (paste-aliases-sheet) opens from the net-carb rule sheet's footer.
- Phase 4 / v0.8.0-alpha (2026-12-13): app.json 0.8.0, versionCode 800, buildNumber "800"; SCHEMA_VERSION stays 4; APP_VERSION/NOTICE_KEY in src/lib/app-version.ts.
  - Scan label is live: local module modules/label-ocr (Apple Vision on iOS, bundled ML Kit text-recognition on Android). The user chose ML Kit as Google ships it and asked the app to say plainly that Google gets usage metrics (tips screen + Android note in the launch notice). Photos are always discarded after save or close.
  - Launch notice (launch-notice.tsx) shows before setup; "Don't show again" is keyed to NOTICE_KEY so it resets every update. Has Call 911, Call/Text 988.
  - (Superseded in v0.8.1) Newly analytics was on in v0.8.0.
- v0.8.1-alpha (2026-12-13): app.json 0.8.1, versionCode 801, buildNumber "801"; SCHEMA_VERSION stays 4; no data changes.
  - Multi-item Quick Paste: utils/parse/split-items.ts splits a paste into foods (one-liners "Name: 140 kcal, 12 g protein", name line + nutrient lines, | or tab tables with a food column). "Total" lines are left out. Any nutrient lines before the first food, or fewer than 2 foods, mean the paste is read as one food (as before). The parser check script asserts that every single-label fixture stays unsplit.
  - Review: paste-items-review.tsx + paste-item-card.tsx + hooks/use-multi-paste-review.ts. Each food has a name, servings, include toggle and its own values. Footer: "Log as separate items (N)" (one meal per food, same slot and Eaten time) and "Combine as 1 meal". It also has Add to recipe (as separate ingredients), Save as preset (one per food) and "Read as one food instead".
  - onAddToRecipe / ScanRequest.onIngredient / openCookbook take arrays (pendingIngredients in nutrition-ui-store).
  - The user turned Newly usage analytics OFF: the Newly.init block and its imports were removed from src/app/_layout.tsx (newly-analytics.json untouched; the SDK sends nothing without init). Do not re-enable it. The ML Kit disclosure stays.
  - Sheet has scrollToField (default true). PasteSheet sets it false because on Android, the KeyboardAwareScrollView inside the lifted sheet over-scrolled and hid the Text box until the first keystroke.

## v0.8.5-alpha Drinks Tracker (build 805, SCHEMA_VERSION still 4, no migration)
- Drinks are Meal entries with slotID 'drinks' + `drink: DrinkInfo` (kind, volumeOz, waterBased, abv?, waterOz?). They count in nutrient totals and ceilings, never in slot cards; drinks under 1 kcal don't reset the fasting timer.
- Water-based target is Targets.drinks.waterOz (default 64 fl oz, user-set, app recommends none). Kinds water/sparkling/flavored_water/water_based count toward it. Legacy Hydration log entries are folded in by drinkDay.
- The Drinks Tracker card replaces HydrationCard on Nutrition. It has paste (variant drinks), scan (mode 'drink'), file upload ("Open a file", text/CSV/MD, cache copy deleted), Log a drink sheet, Electrolytes (the old hydration sheet), a dismissible help notice plus an info button, and an animated water gauge with a success haptic on reaching the target.
- Pasted carbs are never inferred from sugars: only the values that were pasted are recorded.
- The CSV header is now effective_at, category, metric, value, unit, created_at, updated_at. It has a "Drinks" category and "Drinks Tracker (daily total)" rows.

## Nutrition first-visit tour (v0.8.5-alpha, Dec 2026)
- Spotlight coach-mark tour on the Nutrition tab: 4 steps (meal slots → Add a meal row for paste/scan/file → Cookbook + Meal planner → Drinks Tracker). Steps in features/nutrition/utils/tour-steps.ts, logic in hooks/use-nutrition-tour.ts, overlay in components/spotlight-tour.tsx.
- Auto-opens once on first Nutrition focus; persisted flag `nutritionTourDone` in vl-nutrition store (no migration, SCHEMA_VERSION still 4). Done or Skip sets it. "Nutrition tour" pill under Quick log / Repeat recent replays it.
- Measures targets with measureInWindow; bottom limit = min(scroll frame bottom, window − insets.bottom − tab bar 80 Android / 49 iOS) because the Android screen frame runs under the native tab bar. Tall targets (Drinks card) keep their top part ringed above the pinned card.
- Drinks Tracker info sheet stays the full reference; the tour only points to it.

## Native rebuild Phase 1 (Dec 2026): Date Bar, schema 5 archive, restore modes
- Shared Date Bar (src/components/date-bar.tsx; features/day store + useSelectedDay): in-memory, starts Today; Today/Yesterday/2 days ago/Date. Amber "Past day", sky "Planned day" badges (DayBadge). allowFuture only on the Meal planner; everything else caps at today. On Nutrition, Log, Medical and Planner; entry sheets default to the selected day (noon on past days).
- SCHEMA_VERSION 5: <5 migration takes a safety backup, backfills createdAt/updatedAt (+ meal source), then compacts rows older than 90 local days into monthly segments `vl-arc:<meals|entries|marks>:YYYY-MM` (src/lib/storage-core). Newest eye exam / waist pinned hot. "Preparing your data…" screen while it runs.
- Reads: hooks/use-history (useMeals/useEntries/useMarks(fromDay)) merge archive only when fromDay is before the cutoff; hot wins on a shared id. Edits/deletes fall back to the archive. Last meal: hot then latestArchivedMealAt.
- Not archived in Phase 1: mind entries, wearables days, labs. Known limits: loggingStreak sees hot+pinned only; future persist migrations must also be applied to segments.
- Restore: migrateRestored runs the same upgrade (G1); "Restore" keeps stores missing from the file, "Replace everything" is the opt-in wipe (G2). Segments ride in export/restore. CSV log rows now carry ISO created/updated stamps like meals.
- Wording: Charts card is "Recorded change" (buildSummary, "X went from A on date to B on date, down/up …"); mascot-insight.png renamed mascot-summary.png; layout-limit note no longer says "improving".
- Checks: scripts/check-migrations (101), check-archive (29), check-restore (19); pass in Chicago/UTC/Auckland/LA. Tiers and "Reset to the 6 core" untouched (Phase 2).

## Native rebuild Phase 2 (2026-12-13)
- Nutrition persist v3 (pure migrateNutrition in utils/nutrition-migrate.ts, idempotent): snapshots every metric's tier under the old (LEGACY_PRIMARY) defaults so existing profiles see no change; normalizes slot order; presets gain createdAt/updatedAt/categoryIDs (drinks → fixed id cat-drinks-<pid> "Drinks", food → [] Uncategorized); aliases untouched. SCHEMA_VERSION stays 5.
- New defaults: Primary = Calories, Protein, Total fat, Total carbs, Total sugars, Fiber, Cholesterol (CORE_PRIMARY); Net carbs Secondary. 3rd ring = Net carbs if Primary, else Total carbs. Total carbs has no target field, so its ring says "no target". "Reset to the 6 core" (confirm) clears the profile's tier picks and re-enables the core keys.
- Slots: new profiles 8:00/13:00/18:00; exactly 2 slots → dismissible "Add a third meal slot" card (thirdSlotHidden per profile). deleteSlot(id, moveTo) moves hot + archived meals and plans, refuses the last slot. Slot sheet has up/down reorder.
- One "Add food or drink" sheet (Food/Drink toggle; Paste, Scan, File, Quick, Saved, Recipe, Manual) replaces AddMenuSheet; shared ImportGuideSheet "How text, scan and upload work" (Food/Drinks/Recipes/Plans). MicrosCard, SavedMealsCard removed.
- Import kit in src/features/import-kit: .txt/.md/.csv/.json, JSON rows → "Name\nLabel: value" blocks → existing splitter + review. Fixed splitter bug: "Total fat"/"Total carbohydrate" lines were treated as meal-total lines.
- Saved Library sheet: search, All/Food/Drinks/Recent/category chips, one tap logs to the shown day, hold → edit/categories/delete (confirm). Duplicate names ask "Replace or keep both?" (keep → "Name (2)").
- Checks: scripts/check-nutrition-migration.ts (31), check-import-kit.ts (55). Phase 3 done (see below).

## Native rebuild Phase 3 (v0.10.3-alpha, build 1003)
- Version lives in app.json expo.version + ios.buildNumber/android.versionCode, package.json version, and src/lib/app-version.ts (APP_VERSION/APP_BUILD; launch notice re-shows per version). Bump all together.
- Grocery list overlay (grocery-screen.tsx, openGrocery): from planned meals in a date range (recipes scaled by planned/base servings, skipped plans excluded), by hand, or from a recipe; aisle groups; tap to check, hold to remove (confirm); share text/Markdown via the share sheet.
- "What fits" sheet: Saved Library + Cookbook ranked by room left against the person's own targets; Log / Plan tomorrow; copy says no AI, not dietary advice.
- Targets: optional Total carbs (Targets.carbs). setTargets replaces the whole record: always spread existing targets (fixed bug that wiped the drinks water target on save).
- Chart badges: greedy rows (max 3, src/features/trends/utils/marker-lanes.ts); a 4th crowded badge folds into the previous one as "+N"; chart grows taller per row. Range pills scroll full-bleed.
- Tour is 5 steps (tour-steps.ts, TOUR_VERSION 2; nutritionTourVersion re-shows it once to people who finished v1). Step 5 points at the top bar and names the Dashboard/Medical/Reports tabs.
- Removed unused packages: expo-audio, expo-speech, expo-video, expo-network, expo-blur, expo-haptics, slider, picker, pager-view, easing-gradient. Kept peers of heroui-native, expo-router and @newly/sdk-react-native.
- Checks: check-cookbook-importers (133, TZ=America/Chicago), check-grocery-suggestions (66, incl. badge lanes).
- Device-checked on Android: tour, Total carbs, range pills, category arrows. Not yet device-checked: recipe import/scale/Cook Mode, plan import, grocery generation, What fits, Phase 2 leftovers (Add sheet toggle, guide, JSON review, Replace or keep both, past-day edit).

## v0.10.3-alpha device verification (2026-12-13, Android)
- Pass 1 checked: tour pill moved under the Nutrition header (it sat under the tab bar), Add sheet Food/Drink toggle, the guide's 4 tabs with Copy example, "Save as preset" then "Replace or keep both?" (Cancel/Keep both/Replace), chart badge rows.
- Fixes: chart padT = lanes*21+17 when there are 2+ rows (not yet device-checked); preset saved line now says "Find it in the Saved Library."
- Not yet checked: Yesterday one-tap log and edit, all of Pass 2 (Cookbook import/scale/Cook Mode, plan import Dec 14/20, grocery, What fits). Emulator now has sample demo data loaded.
- Pass 2 (2026-12-13): checked chart clearance, Yesterday Saved Library log/edit, What fits (labels + "It is not dietary advice."), and the Edit-meal keyboard. Fixes: LANE_STEP 24; Sheet moves its footer into the scroll content while the keyboard is up (useKeyboardState); recipe-import and plan-import now have a full-width "Paste from clipboard" (reads at once). Not yet device-checked: the paste buttons, recipe 4 servings, scaling, Cook Mode, plan on Dec 14/20, grocery. The Android Fast Refresh went stale once; a reused build_mobile_preview reloaded it.

- v0.10.3-alpha final Android pass (Dec 13 2026): recipe/plan imports have "Paste from clipboard"; plan import maps meal words to slots by day position (Breakfast→first, Lunch→middle, Dinner/Snack→last, sorted by order then defaultMinutes) because the demo profile mixes "Meal 1-3" with "Sample meal 1/2" slots sharing order values; chart badge width estimate is 30 + 7.6/char with GAP 6 (Android measured "Magnesium" ≈97 pt), LANE_STEP 24.

- Text equivalence layer (Dec 13 2026): src/lib/text-equivalents.ts is the ONE variant→canonical table (nutrient labels + units, normalizeTerm folds case/periods/hyphens/slashes). Used by parse/aliases (separator-flexible matchAlias; short words pro/pot/sod/calc/fib/sug/fe/cal count only beside an amount, so "Pot Roast" stays a name), parse/units, parse-text PRINTED_UNIT_SRC, split-items ENERGY/MASS, read-nutrition, recipe/plan CSV+JSON headers (nutrientHeader: "Sat. Fat (g)", "sodium_mg", camelCase), cook/units (unitKey/countUnit/unitFor), grocery consolidate + lines. Display is plural above 1 ("2 cans", "1 1/2 cups", "1 cup"); symbols never pluralize (tbsp, oz, g). split-items masks parentheses so "(Extra Salt)" / "(No Salt ... - 1 burger)" are order notes and the name separator is the last ":"/"=" outside parens. Tests: scripts/check-text-equivalents.ts (138). Device-checked on Android: McDonald's 2-line paste → 2 foods, 480/690 cal, combined 1170 cal · 50 g protein, no warnings.

## Phase A–F build (Dec 25 2026, v0.10.3-alpha, build 1003, SCHEMA_VERSION 5)
- Parser: servingFromParen (`(226g, 1 sandwich)`), serving-weight-plus-energy branch in parseText, prefix stripping in cleanLine + tidyName, comma header splitting; parseLineAs override + firstAmountOf; Map to… value/unit editing, "Use as serving info", "Ignore line".
- Correction memory: CorrectionMemory in vl-nutrition (persist version 4, migrateNutrition adds corrections: []), utils/correction-memory.ts (unit families, outlier, ambiguous quarantine), review prefill/badge/undo, settings list/clear, wipe-profile clears corrections; scripts/check-correction-memory.ts (38).
- Drinks parity: DrinkSheet + DrinkReviewSheet use NutrientFields/useNutrientForm; useDrinkReview manual overrides.
- Grocery CSV: groceryCSV + "Share CSV"; shared csvCell/csvRows in src/lib/csv.ts (report.ts uses it too).
- Action consolidation: Repeat recent moved into AddEntrySheet; top-level Quick log/Repeat recent row removed.
- Food Library: built-in FOOD_LIBRARY (~80 common foods) in data/food-library.ts, read directly by Saved Library sheet under "Common foods" chip (tap logs, hold saves); no store/migration.
- Archive: stays meals/entries/marks only (documented in archive.ts); wipe-profile clears corrections.
- Website nav label "Get the Alpha"; APK_VERSION/DOWNLOAD_VERSION/APK_URL all v0.10.3-alpha; analytics stays off (SDK never initialised; newly-analytics.json left as Newly writes it).
- Android dev-client gotcha: typing r/p/i via hardware key events inside a Modal triggers expo-dev-menu reload (activity.isAcceptingText() false in dialog window). Not an app bug; release builds unaffected. Device check of paste flow blocked by this + no paste tool in check-app.
- v0.12.0-alpha (2026-12-25): Medical & Labs overhaul closed out. Scan→Import handoff now lives in labs-ui-store (importOpen/openImport/closeImport); review-import-sheet loads pending text via a ref (no useCallback); parser keeps <=/>= comparators and Reactive/Nonreactive qualitative; result form has optional printed flag chips H/L/A/★ (LabFlag in types/labs.ts, never auto-computed); panel-sheet dead var removed. Version synced to 0.12.0-alpha / build 1200 across app.json, package.json, app-version.ts, website copy (APK_URL still the v0.10.3-alpha release file). SCHEMA_VERSION stays 5. iOS simulator preview exited after splash on both check attempts (no JS/native error) — device verification deferred.
- v0.13.0-alpha Micro-turn B (2026-12-26): Food Library UI in SavedLibrarySheet — group chips (LIBRARY_GROUPS incl. Recipes via recipesForProfile), confidence filter + badges, chain chips, searchFoodLibrary, FoodLogSheet/RecipeLogSheet with ServingMultiplier (0.5×/1×/1.5×/2×/custom) + CeilingPreview, drink routing via drinkFor (isDrink/volumeFlOz/kind), saveCommon preserves drink info only (seed metadata never persisted into SavedMeal/backups), Keyboard.dismiss on save. logPreset now takes multiplier + source. Parser: fl oz in parens counts as serving (serving.ts/parse-text.ts). Import kit: CSV rows + JSON metadata keys skipped (read-import.ts). SCHEMA_VERSION stays 5; newly-analytics.json untouched.
