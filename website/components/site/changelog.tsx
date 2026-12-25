import { ChevronDown } from "lucide-react";

import { ReleaseVersion } from "@/components/cms/release-link";

interface ReleaseGroup {
  heading: string;
  items: string[];
}

interface Release {
  version: string;
  from: string;
  date: string;
  title: string;
  groups: ReleaseGroup[];
}

const releases: Release[] = [
  {
    version: "v0.13.0-alpha",
    from: "v0.12.0",
    date: "Dec 25, 2026",
    title: "Log hubs, swelling check-ins, and a bigger food library.",
    groups: [
      {
        heading: "Log tab",
        items: [
          "Quick Record is grouped into category hubs, with Daily Launch and Recent Entries still one tap away.",
          "New Edema & Swelling check-in: record 2 to 5 checks a day with location, left and right ankle and calf circumference, optional 0 to 4 ratings, elevation notes and free text.",
          "The swelling form carries a permanent note that it is an informational record only, and it never labels a reading as normal or abnormal.",
        ],
      },
      {
        heading: "Food library",
        items: [
          "The built-in library is split into everyday foods, drinks and supplements, McDonald's and Perkins, with filter chips, chain search and source notes.",
          "Log any library item at 0.5x, 1x, 1.5x, 2x or a custom multiplier, with a ceiling preview before saving.",
        ],
      },
    ],
  },
  {
    version: "v0.12.0-alpha",
    from: "v0.10.3",
    date: "Dec 25, 2026",
    title: "Medical and labs, organized as printed.",
    groups: [
      {
        heading: "Lab reports",
        items: [
          "Results, printed reference ranges, qualitative results such as Nonreactive, and printed flags (H, L, A, ★) are recorded exactly as they appear on your report.",
          "Facility, ordering clinician, and the collected date and time printed on the report can be saved with each test.",
          "Scan a printed lab report with your phone camera: the text is read on the phone (Apple Vision on iPhone, Google ML Kit on Android), and the photo is deleted when the text is handed to review or the screen closes.",
          "The app's comparison with the printed range is labeled separately from the report's own flag. Nothing is diagnosed or interpreted.",
          "A multi-column warning appears when pasted text holds more than one result per line.",
        ],
      },
      {
        heading: "Fixes",
        items: [
          "Scanning a lab report now opens the import review automatically with the scanned text loaded.",
          "The import review no longer reloads the scanned text on unrelated screen updates.",
        ],
      },
    ],
  },
  {
    version: "v0.10.3-alpha",
    from: "v0.8.5",
    date: "Dec 13, 2026",
    title: "Rebuilt on native screens. Plan the week, shop the list.",
    groups: [
      {
        heading: "Dates and storage",
        items: [
          "Shared Date Bar on Nutrition, Log, Medical and the Meal planner: Today, Yesterday, 2 days ago, or pick a date. An amber “Past day” or sky “Planned day” badge shows when you're off today, and new entries go to the day you picked.",
          "90-day archive: records older than 90 days are packed into monthly storage so the app stays fast. A safety backup is taken first, and older records stay viewable and editable.",
          "Restore vs Replace everything: “Restore” keeps any data not in the backup file. “Replace everything” is a separate choice that wipes first.",
          "The Charts card now reads “Recorded change”: X went from A on one date to B on another.",
        ],
      },
      {
        heading: "Nutrition, reorganized",
        items: [
          "New default metrics: Calories, Protein, Total fat, Total carbs, Total sugars, Fiber and Cholesterol, with Net carbs in Secondary. Existing profiles keep their setup, and “Reset to the 6 core” brings back the new defaults.",
          "Meal slots: new profiles start at 8:00, 13:00 and 18:00. With two slots, a card you can dismiss offers a third. Slots can be reordered, and deleting one moves its meals and plans to the slot you choose.",
          "One “Add food or drink” sheet with a Food/Drink toggle and every way to add: Paste, Scan, File, Quick, Saved, Recipe, Manual. It includes a “How text, scan and upload work” guide with examples you can copy.",
          "Import kit: upload .txt, .md, .csv or .json files of foods, drinks, recipes or meal plans.",
          "Saved Library: search, All/Food/Drinks/Recent and your own category chips. One tap logs to the day shown; press and hold to edit, set categories or delete. Saving a name that already exists asks “Replace or keep both?”",
        ],
      },
      {
        heading: "Plan the week, shop the list",
        items: [
          "Grocery list from planned meals over a date range (recipes scaled to your planned servings), from a recipe, or by hand. Grouped by aisle: tap to check off, hold to remove, share as text.",
          "What fits: your saved foods and recipes, ranked by the room left against your own targets. Log it now or plan it for tomorrow. No AI, and not dietary advice.",
          "An optional Total carbs target.",
          "Recipe and meal-plan imports have “Paste from clipboard”, and meal-plan imports match Breakfast, Lunch and Dinner to your slots.",
        ],
      },
      {
        heading: "Charts, tour and text matching",
        items: [
          "Event badges stack in up to 3 rows instead of overlapping, and crowded ones fold into “+N”. Range pills scroll edge to edge.",
          "Tour v2: 5 steps, with a new last step showing the top bar and the Dashboard, Medical and Reports tabs. It shows once more to people who finished the old tour.",
          "One shared table of label spellings, so “Sat. Fat”, “sodium_mg”, “Tot Carb” and other variants read correctly everywhere. Short words like “Pot” only count as a nutrient beside an amount, so “Pot Roast” stays a food name.",
          "Counts read naturally (“2 cans”, “1 1/2 cups”) while symbols stay as they are (tbsp, oz, g). Order notes in parentheses, like “(Extra Salt)”, stay part of the food name.",
        ],
      },
      {
        heading: "Fixes",
        items: [
          "Saving targets no longer wipes your water target.",
          "Form buttons stay reachable while the keyboard is open.",
          "The Nutrition tour pill moved under the header; it sat behind the tab bar on Android.",
          "“Total fat” and “Total carbohydrate” lines are no longer read as a meal-total line.",
          "Unused packages removed, so the app is smaller.",
        ],
      },
    ],
  },
  {
    version: "v0.8.5-alpha",
    from: "v0.8.1",
    date: "Dec 13, 2026",
    title: "Drinks Tracker",
    groups: [
      {
        heading: "Drinks Tracker",
        items: [
          "Replaces the old Hydration card on Nutrition.",
          "Log drinks by paste, scan, file upload (text, CSV or Markdown) or a “Log a drink” form.",
          "Water-based target: 64 fl oz by default, and yours to change. Water, sparkling, flavored and other water-based drinks count toward it, and so do your old hydration entries.",
          "An animated water gauge, with a little buzz when you reach your target.",
          "Drinks count toward nutrient totals and ceilings. Drinks under 1 calorie don't reset your fasting timer.",
          "Electrolytes moved into the tracker, with a help notice you can dismiss and an info button.",
          "Pasted carbs are never guessed from sugars. Only what you pasted is recorded.",
        ],
      },
      {
        heading: "Nutrition tour and exports",
        items: [
          "A 4-step guided tour on your first visit: meal slots, Add a meal, Cookbook and Meal planner, Drinks Tracker. Replay it from the “Nutrition tour” pill.",
          "CSV export now has full created and updated time stamps, and a “Drinks” category with daily totals.",
        ],
      },
    ],
  },
  {
    version: "v0.8.1-alpha",
    from: "v0.8.0",
    date: "Dec 12, 2026",
    title: "Paste several foods at once",
    groups: [
      {
        heading: "Multi-item Quick Paste",
        items: [
          "Quick Paste splits a paste into separate foods: one-line entries (“Burger: 540 kcal, 25 g protein”), a name followed by nutrient lines, or tables. “Total” lines are left out.",
          "Each food gets its own card in the review: name, servings, an include switch and its own values.",
          "Log as separate items, Combine as 1 meal, or Read as one food instead. Add them all to a recipe as separate ingredients, or save each as a preset.",
        ],
      },
      {
        heading: "Privacy and fixes",
        items: [
          "The app's usage analytics are off. The app sends no usage data, apart from the Google ML Kit note on Android, which stays disclosed.",
          "Android: the Paste text box no longer hides until you start typing.",
        ],
      },
    ],
  },
  {
    version: "v0.8.0-alpha",
    from: "v0.5.5",
    date: "Dec 12, 2026",
    title: "Faster food logging",
    groups: [
      {
        heading: "Nutrition logging",
        items: [
          "A net-carb rule you control: subtract fiber, and sugar alcohols by type (erythritol and allulose 100%, others 50%). Dashboard, Charts and Reports use the same rule.",
          "Primary, Secondary and Hidden metrics: choose which nutrients show up front, per profile.",
          "Ceilings: set a limit for any nutrient. Going past it shows a rose bar with “Over the ceiling you set by X.”",
          "Today and Yesterday chips on Nutrition and in the meal forms.",
          "Quick log records a rough meal in seconds. Repeat recent shows your last 10 different meals, one tap to log again. Saved meals can be renamed and logged with a serving multiplier.",
        ],
      },
      {
        heading: "Quick Paste",
        items: [
          "Paste a nutrition label or app export as text; it's read entirely on your phone.",
          "Review every value before saving. %DV values are only recorded after you confirm the conversion.",
          "“Remember” teaches the app your own label names for future pastes. Save any paste as a preset.",
        ],
      },
      {
        heading: "Cookbook and Meal planner",
        items: [
          "Build recipes from manual entry, Quick Paste or presets, with values per serving from the recipe's yield.",
          "Plan meals ahead. Planned meals never count toward totals, ceilings or the fasting timer until you log them.",
          "Logging a recipe picks the meal slot that matches the time of day.",
        ],
      },
      {
        heading: "Scan label and launch notice",
        items: [
          "Photograph a nutrition label and the text is read on your phone: Apple Vision on iPhone, Google ML Kit on Android. Photos are always deleted after you save or close.",
          "On Android, the app says plainly that Google receives usage metrics from ML Kit.",
          "A “Before you start” notice with Call 911 and Call or Text 988. “Don't show again” lasts until the next update.",
        ],
      },
    ],
  },
  {
    version: "v0.5.5-alpha",
    from: "v0.5.2",
    date: "Dec 10, 2026",
    title: "New look",
    groups: [
      {
        heading: "New look",
        items: [
          "New app icon and new Vital Baselines logos for light and dark mode.",
          "Teal and violet replace the old crimson and indigo accents; light mode has a warm cream background and dark mode a deeper navy.",
          "Switches, range chips and the “View charts” button use the new accent color.",
        ],
      },
      {
        heading: "Under the hood",
        items: [
          "The version now shows correctly as “v0.5.5-alpha” in diagnostics and feedback reports instead of “1.0.0”.",
          "No data changes: your records carry over as they are.",
        ],
      },
    ],
  },
];

function ReleaseBody({ release }: { release: Release }) {
  return (
    <div className="grid gap-8 px-6 pb-7 sm:px-8 md:grid-cols-2">
      {release.groups.map((g) => (
        <div key={g.heading} className="flex flex-col gap-3">
          <h4 className="font-mono text-xs uppercase tracking-[0.16em] text-sub">{g.heading}</h4>
          <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-muted-foreground">
            {g.items.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function Changelog() {
  return (
    <section className="border-t border-border" aria-labelledby="whats-new">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
        <div className="flex max-w-3xl flex-col gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">
            What&apos;s new · <ReleaseVersion />
          </span>
          <h2 id="whats-new" className="font-display text-4xl font-bold sm:text-5xl">Changelog.</h2>
          <p className="text-muted-foreground">Every release since v0.5.2. Tap a release to see what changed.</p>
        </div>
        <ol className="mt-12 flex flex-col gap-4">
          {releases.map((r, i) => (
            <li key={r.version}>
              <details open={i === 0} className={`group rounded-2xl border bg-card ${i === 0 ? "border-primary/60" : "border-border"}`}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 px-6 py-5 sm:px-8 [&::-webkit-details-marker]:hidden">
                  <span className="font-mono text-sm text-primary">{r.version}</span>
                  {i === 0 ? <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">Latest</span> : null}
                  <span className="font-mono text-xs text-sub">
                    from {r.from} · {r.date}
                  </span>
                  <h3 className="w-full font-display text-xl font-semibold sm:w-auto sm:flex-1">{r.title}</h3>
                  <ChevronDown className="h-5 w-5 shrink-0 text-sub transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ReleaseBody release={r} />
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
