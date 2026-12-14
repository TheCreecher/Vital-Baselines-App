import { ReleaseVersion } from "@/components/cms/release-link";

const releases: { version: string; title: string; items: string[] }[] = [
  {
    version: "v0.10.3-alpha",
    title: "Plan the week, shop the list",
    items: [
      "Grocery list built from your Meal planner",
      "What fits: Saved Library foods that fit what's left of today's targets",
      "Choose net carbs or total carbs as your carb target",
      "Badges on chart rows for the values you've flagged",
      "A shorter five-step Nutrition tour you can replay any time",
    ],
  },
  {
    version: "v0.10",
    title: "Rebuilt on native screens",
    items: [
      "A shared Date Bar across every tab",
      "A monthly archive covering the last 90 days",
      "Restore adds a backup to your records; Replace everything swaps them, after you confirm",
      "One Add sheet for foods, drinks and recipes, with a JSON and CSV import kit",
      "Saved Library categories, and a choice to replace or keep both when an import matches",
    ],
  },
  {
    version: "v0.8",
    title: "Faster food logging",
    items: [
      "Scan a nutrition label with the camera, read on the phone",
      "Multi-item Quick Paste, saved as separate foods or one combined meal",
      "Drinks Tracker with a water-based daily target",
      "Cookbook and Meal planner; planned meals never count until you log them",
    ],
  },
];

export function Changelog() {
  return (
    <section className="border-t border-border" aria-labelledby="whats-new">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
        <div className="flex max-w-3xl flex-col gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">
            What&apos;s new · <ReleaseVersion />
          </span>
          <h2 id="whats-new" className="font-display text-4xl font-bold sm:text-5xl">Changelog.</h2>
        </div>
        <ol className="mt-12 grid gap-6 lg:grid-cols-3">
          {releases.map((r, i) => (
            <li key={r.version} className={`flex flex-col gap-4 rounded-2xl border bg-card p-6 ${i === 0 ? "border-primary/60" : "border-border"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm text-primary">{r.version}</span>
                {i === 0 ? <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">Latest</span> : null}
              </div>
              <h3 className="font-display text-xl font-semibold">{r.title}</h3>
              <ul className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
                {r.items.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
