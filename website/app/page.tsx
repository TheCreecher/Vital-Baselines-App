import Link from "next/link";
import {
  Activity,
  ArchiveRestore,
  CalendarCheck,
  FlaskConical,
  LineChart,
  Lock,
  NotebookPen,
  Pill,
  Salad,
  Smartphone,
  UserX,
  FileLock2,
  type LucideIcon,
} from "lucide-react";

import { CmsBlocks } from "@/components/cms/cms-blocks";
import { AlphaStatusCard } from "@/components/site/alpha-status-card";
import { Changelog } from "@/components/site/changelog";
import { InformationalNote } from "@/components/site/informational-note";
import { NewsletterSignup } from "@/components/site/newsletter-signup";
import { APP_LOCK } from "@/lib/copy";

const readout = [
  { label: "Resting HR", value: "62", unit: "bpm", tone: "text-primary" },
  { label: "Fasting glucose", value: "94", unit: "mg/dL", tone: "text-sub" },
  { label: "Water today", value: "88", unit: "oz", tone: "text-primary" },
  { label: "Sleep", value: "7.2", unit: "h", tone: "text-sub" },
];

interface Feature {
  icon: LucideIcon;
  title: string;
  lead?: string;
  body: string;
  points: string[];
}

const features: Feature[] = [
  {
    icon: FlaskConical,
    title: "Lab reports in one place",
    body: "Keep every panel you've had drawn in one record on your phone, instead of scattered across portals and paper.",
    points: [
      "Import a lab report from pasted text or a text-based PDF, read on the phone and never uploaded",
      "Review and edit every row before it's saved",
      "Reference ranges and flags kept exactly as your report printed them, or as you enter them",
      "Chart any marker across every report you've saved",
      "Lab retake reminders that show as due banners",
    ],
  },
  {
    icon: Activity,
    title: "Vitals and body measurements",
    body: "Record the numbers you take at home, from blood pressure to full tailor measurements, on whatever schedule you choose.",
    points: [
      "Blood pressure, resting heart rate, weight, body fat and more",
      "Full-body measurements with a cadence you set",
      "Sleep and PAP therapy summaries",
      "Import an Oura ring data export file for sleep, HRV and readiness, with no Oura account connection",
      "Custom fields for anything else you measure",
    ],
  },
  {
    icon: Salad,
    title: "Nutrition, sugars and hydration",
    body: "Record meals with their macros and micronutrients against targets you set yourself, then plan the week ahead.",
    points: [
      "Quick Paste: paste a meal or a list of foods and review every line before it's saved, read on the phone",
      "Scan a nutrition label with the camera; the numbers it reads are shown for you to check",
      "Cookbook of your own recipes, a Meal planner, and a Grocery list built from the plan",
      "What fits: foods from your Saved Library that fit what's left of today's targets",
      "Net or total carbs, added sugars and sugar alcohols tracked as their own lines",
      "Drinks Tracker with a water-based daily target and today's list of drinks",
    ],
  },
  {
    icon: NotebookPen,
    title: "Daily accountability",
    body: "Make recording a habit that takes seconds, then look back on what each day held.",
    points: [
      "A shared Date Bar to move between days on every tab",
      "A Daily form with the fields you pick, filled in one pass",
      "Quick Log for a single value on the go",
      "Journal with time-of-day slots (morning, midday, evening, night, shift, anytime) and tags",
      "Recheck-due banners for the measurements and labs you schedule",
    ],
  },
  {
    icon: LineChart,
    title: "Your baseline history",
    lead: "See where your normal sits and how it's moving.",
    body: "Charts show your own values over weeks and months, plotted as you entered them. No scores, ratings or verdicts.",
    points: [
      "Latest value for each metric you follow on the Dashboard",
      "Trend lines over weeks, months and years",
      "Your own entries side by side, from labs to body measurements",
      "Separate profiles for each person who shares the phone",
    ],
  },
  {
    icon: CalendarCheck,
    title: "Ready for appointments",
    lead: "Bring organized numbers and your own questions; your clinician interprets them.",
    body: "Prepare for a visit with everything in one place, then hand over a clean report.",
    points: [
      "A clinician book with names and locations",
      "Upcoming appointments at a glance",
      "A \"Before your visit\" list with the next appointment, prep items and referrals",
      "A PDF report built on the phone, with the sections you choose",
    ],
  },
  {
    icon: ArchiveRestore,
    title: "Backups and imports you control",
    body: "Move your records in and out as files you hold, with no account and no cloud copy.",
    points: [
      "A JSON and CSV import kit with templates for foods, recipes and past entries",
      "Saved Library with categories for the foods and drinks you log most",
      "A monthly archive covering the last 90 days, kept on the phone",
      "Restore adds a backup to what's there; Replace everything swaps it out, after you confirm",
    ],
  },
  {
    icon: Pill,
    title: "Medical records you keep",
    body: "The history you're asked to recite at every intake, kept current and on hand.",
    points: [
      "Medications and the doses you record, with refill reminders",
      "Conditions you keep track of",
      "Vision prescriptions for glasses and contacts",
      "Eye exam history",
    ],
  },
];

const screens = [
  { file: "dashboard", title: "Dashboard", caption: "Averages for the chosen range, compared with the previous range.", alt: "Vital Baselines Dashboard showing sample weight, body fat, heart rate and blood pressure averages" },
  { file: "nutrition", title: "Nutrition", caption: "Today's meals, drinks and targets, with Quick Paste and Scan label.", alt: "Vital Baselines Nutrition tab showing sample meals, macros and drink totals for the day" },
  { file: "medical", title: "Medical", caption: "Lab panels with the reference range labels you set.", alt: "Vital Baselines Medical tab showing sample lab panels with reference range labels" },
  { file: "reports", title: "Reports", caption: "Pick a date range and visit preset, then prepare a report to share yourself.", alt: "Vital Baselines Reports tab showing the date range picker and visit presets" },
];

const privacy: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Smartphone, title: "Data only on the phone", body: "Everything you enter is saved in the app's private storage and works with no connection." },
  { icon: UserX, title: "No account", body: "There's nothing to sign up for in the app and no server holding your records." },
  { icon: FileLock2, title: "Lab PDFs never uploaded", body: "Lab reports are read on the phone. Reports and backups leave only when you share them." },
  { icon: Lock, title: "App lock, optional", body: APP_LOCK },
];

export default function Home() {
  return (
    <>
      <section className="grain relative isolate overflow-hidden">
        <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="absolute -top-40 right-[-10%] -z-10 h-[520px] w-[520px] rounded-full bg-primary/15 blur-3xl animate-drift" />
        <div className="absolute bottom-[-30%] left-[-10%] -z-10 h-[420px] w-[420px] rounded-full bg-sub/10 blur-3xl" />

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-14 pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
          <div className="flex flex-col gap-7">
            <span className="animate-rise inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-sub">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Offline · on-device · no account
            </span>
            <h1 className="animate-rise font-display text-5xl font-bold leading-[0.95] sm:text-6xl lg:text-7xl" style={{ animationDelay: "0.08s" }}>
              Your numbers.
              <br />
              Your phone.
              <br />
              <span className="text-primary">Nobody else&apos;s.</span>
            </h1>
            <p className="animate-rise max-w-xl text-lg leading-relaxed text-muted-foreground" style={{ animationDelay: "0.16s" }}>
              Vital Baselines is a private record of your health: labs, vitals, nutrition, hydration, medications and vision exams, entered by you and kept on your phone. Record it, organize it, chart it, and prepare a clean report for your next visit.
            </p>
            <div className="animate-rise flex flex-wrap gap-3" style={{ animationDelay: "0.24s" }}>
              <Link href="/alpha" className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
                Android alpha access
              </Link>
              <Link href="/privacy" className="rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-card">
                How your data is handled
              </Link>
            </div>
          </div>

          <div className="animate-rise relative" style={{ animationDelay: "0.2s" }}>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card/90 p-6 shadow-[0_30px_80px_-30px_rgb(var(--primary)/0.35)] backdrop-blur">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Sample readout</span>
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-sub">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sub" /> local
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {readout.map((r) => (
                  <div key={r.label} className="rounded-xl border border-border bg-background/70 p-4">
                    <div className="text-xs text-muted-foreground">{r.label}</div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className={`font-mono text-3xl font-semibold tabular-nums ${r.tone}`}>{r.value}</span>
                      <span className="font-mono text-xs text-muted-foreground">{r.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="relative mt-4 overflow-hidden rounded-xl border border-border bg-background/70 p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Weight · 12 weeks</span>
                  <span className="font-mono">chart</span>
                </div>
                <svg viewBox="0 0 300 80" className="mt-3 h-20 w-full text-primary" aria-hidden>
                  <path
                    className="trace"
                    d="M0 18 C 25 20, 40 26, 60 28 S 100 30, 120 38 S 160 42, 180 48 S 220 52, 240 58 S 280 62, 300 64"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="ticks mt-2 h-3 w-full" />
                <div className="sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-primary/10 to-transparent" />
              </div>
            </div>
            <p className="mt-3 text-center font-mono text-[11px] text-muted-foreground">Illustration with sample values</p>
          </div>
        </div>

        <div className="animate-rise mx-auto max-w-6xl px-5 pb-20" style={{ animationDelay: "0.3s" }}>
          <AlphaStatusCard />
        </div>
      </section>

      <section className="border-t border-border" aria-labelledby="example-screens">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
          <div className="flex max-w-3xl flex-col gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Example data</span>
            <h2 id="example-screens" className="font-display text-4xl font-bold sm:text-5xl">Screens from the app.</h2>
            <p className="leading-relaxed text-muted-foreground">
              Example data. Screens from the app with made-up sample values, not real health records. The screens follow your phone&apos;s light or dark setting.
            </p>
          </div>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {screens.map((s) => (
              <figure key={s.file} className="flex flex-col gap-3">
                <div className="relative overflow-hidden rounded-[2rem] border border-border bg-card p-2">
                  <span className="absolute left-4 top-4 z-10 rounded-full bg-background/90 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sub">
                    Sample values
                  </span>
                  <picture>
                    <source srcSet={`/screens/${s.file}-light.webp`} media="(prefers-color-scheme: light)" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/screens/${s.file}-dark.webp`} alt={s.alt} width={540} height={1134} loading="lazy" className="h-auto w-full rounded-[1.5rem]" />
                  </picture>
                </div>
                <figcaption className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{s.title}.</span> {s.caption}
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-8 rounded-xl border border-border bg-card/60 px-4 py-3 text-sm leading-relaxed text-foreground/90">
            For personal record-keeping only. Not medical advice. Everything you enter is stored on your device only.
          </p>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:py-24">
          <div className="flex max-w-3xl flex-col gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">What it records</span>
            <h2 className="font-display text-4xl font-bold sm:text-5xl">One record, laid out like an instrument panel.</h2>
          </div>

          <div className="mt-14 flex flex-col">
            {features.map((f, i) => (
              <article key={f.title} className="grid gap-6 border-t border-border py-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card">
                      <f.icon className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")} / {String(features.length).padStart(2, "0")}</span>
                  </div>
                  <h3 className="font-display text-2xl font-semibold sm:text-3xl">{f.title}</h3>
                  {f.lead ? <p className="font-display text-lg font-medium text-sub">{f.lead}</p> : null}
                  <p className="leading-relaxed text-muted-foreground">{f.body}</p>
                </div>
                <ul className="flex flex-col gap-2.5 self-center">
                  {f.points.map((p) => (
                    <li key={p} className="flex gap-3 rounded-xl border border-border bg-card/60 px-4 py-3 text-sm leading-relaxed">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="mt-4">
            <InformationalNote />
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card/40">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:py-24 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="flex flex-col gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Built private</span>
            <h2 className="font-display text-4xl font-bold">Health data belongs on the device in your pocket.</h2>
            <p className="text-muted-foreground">
              Reports and backups leave the phone only when you share them yourself.{" "}
              <Link href="/privacy" className="font-medium text-primary hover:underline">
                Read the privacy policy
              </Link>
              .
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {privacy.map((p) => (
              <div key={p.title} className="flex flex-col gap-3 rounded-xl border border-border bg-background/80 p-6">
                <p.icon className="h-5 w-5 text-primary" strokeWidth={1.75} aria-hidden />
                <h3 className="font-semibold">{p.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Changelog />

      <CmsBlocks slug="/" />

      <NewsletterSignup />
    </>
  );
}
