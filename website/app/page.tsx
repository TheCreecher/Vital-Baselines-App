import Link from "next/link";
import {
  Activity,
  Moon,
  Eye,
  FileText,
  FlaskConical,
  Lock,
  NotebookPen,
  Salad,
  Users,
  WifiOff,
} from "lucide-react";

const readout = [
  { label: "Resting HR", value: "62", unit: "bpm", tone: "text-primary" },
  { label: "Fasting glucose", value: "94", unit: "mg/dL", tone: "text-accent" },
  { label: "Water today", value: "88", unit: "oz", tone: "text-primary" },
  { label: "Sleep", value: "7.2", unit: "h", tone: "text-[hsl(43_96%_56%)]" },
];

const tabs = [
  {
    n: "01",
    name: "Dashboard",
    icon: Activity,
    body: "Your baselines at a glance: the latest value for each metric you follow, trend lines over weeks and months, and banners when a recheck you set is due.",
  },
  {
    n: "02",
    name: "Log",
    icon: NotebookPen,
    body: "Vitals, weight, sleep, fasting and meal timing, plus a journal with time-of-day slots and tags. Log one value fast or fill in the whole day at once.",
  },
  {
    n: "03",
    name: "Nutrition",
    icon: Salad,
    body: "Macros and micronutrients against targets you set, and hydration counted in ounces with a running list of today's drinks.",
  },
  {
    n: "04",
    name: "Medical",
    icon: FlaskConical,
    body: "Lab panels, medications, conditions, vision prescriptions and a book of your clinicians. Import a lab report from its text or a text-based PDF and review every row before saving.",
  },
  {
    n: "05",
    name: "Reports",
    icon: FileText,
    body: "Choose the sections, then build a clean PDF on the phone to bring to an appointment or keep for your records. Turn on App lock and Face ID guards the app and every export.",
  },
];

const principles = [
  { icon: WifiOff, title: "Works with no connection", body: "Everything you enter is saved on the phone and works fully offline." },
  { icon: Lock, title: "No account, no sign-in", body: "There's nothing to sign up for and no server holding your records." },
  { icon: Users, title: "Profiles for the household", body: "Keep separate records for each person who shares the phone." },
  { icon: Eye, title: "Values stay as entered", body: "The app records and charts your numbers. It doesn't diagnose or advise." },
];

export default function Home() {
  return (
    <>
      <section className="grain relative isolate overflow-hidden">
        <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="absolute -top-40 right-[-10%] -z-10 h-[520px] w-[520px] rounded-full bg-[hsl(188_86%_53%/0.14)] blur-3xl animate-drift" />
        <div className="absolute bottom-[-30%] left-[-10%] -z-10 h-[420px] w-[420px] rounded-full bg-[hsl(158_64%_52%/0.10)] blur-3xl" />

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-20 lg:grid-cols-[1.1fr_0.9fr] lg:pt-28">
          <div className="flex flex-col gap-7">
            <span className="animate-rise inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Offline · on-device · no account
            </span>
            <h1 className="animate-rise font-display text-5xl font-bold leading-[0.95] sm:text-6xl lg:text-7xl" style={{ animationDelay: "0.08s" }}>
              Your numbers.
              <br />
              Your phone.
              <br />
              <span className="text-primary">Nobody else&apos;s.</span>
            </h1>
            <p className="animate-rise max-w-xl text-lg leading-relaxed text-muted-foreground" style={{ animationDelay: "0.16s" }}>
              Vital Baselines is a private record of your health: vitals, nutrition, hydration, labs, vision exams and more, entered by you and kept on your phone. See where your baselines sit, watch them move, and take a clean report to your next visit.
            </p>
            <div className="animate-rise flex flex-wrap gap-3" style={{ animationDelay: "0.24s" }}>
              <a href="#features" className="rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
                See what it tracks
              </a>
              <Link href="/privacy" className="rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-card">
                How your data is handled
              </Link>
            </div>
          </div>

          <div className="animate-rise relative" style={{ animationDelay: "0.2s" }}>
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card/80 p-6 shadow-[0_30px_80px_-30px_hsl(188_86%_53%/0.35)] backdrop-blur">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Sample readout</span>
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-accent">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" /> local
                </span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {readout.map((r) => (
                  <div key={r.label} className="rounded-xl border border-border/70 bg-background/60 p-4">
                    <div className="text-xs text-muted-foreground">{r.label}</div>
                    <div className="mt-1 flex items-baseline gap-1">
                      <span className={`font-mono text-3xl font-semibold tabular-nums ${r.tone}`}>{r.value}</span>
                      <span className="font-mono text-xs text-muted-foreground">{r.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="relative mt-4 overflow-hidden rounded-xl border border-border/70 bg-background/60 p-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Weight · 12 weeks</span>
                  <span className="font-mono">trend</span>
                </div>
                <svg viewBox="0 0 300 80" className="mt-3 h-20 w-full" aria-hidden>
                  <path
                    className="trace"
                    d="M0 18 C 25 20, 40 26, 60 28 S 100 30, 120 38 S 160 42, 180 48 S 220 52, 240 58 S 280 62, 300 64"
                    fill="none"
                    stroke="hsl(188 86% 53%)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="ticks mt-2 h-3 w-full" />
                <div className="sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[hsl(188_86%_53%/0.08)] to-transparent" />
              </div>
            </div>
            <p className="mt-3 text-center font-mono text-[11px] text-muted-foreground/70">Illustration with sample values</p>
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 border-t border-border/60">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Five tabs</span>
            <h2 className="font-display text-4xl font-bold sm:text-5xl">One record, laid out like an instrument panel.</h2>
          </div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
            {tabs.map((t) => (
              <article key={t.name} className="group flex flex-col gap-4 bg-background p-7 transition-colors hover:bg-card">
                <div className="flex items-center justify-between">
                  <t.icon className="h-6 w-6 text-primary" strokeWidth={1.75} />
                  <span className="font-mono text-xs text-muted-foreground">{t.n}</span>
                </div>
                <h3 className="font-display text-2xl font-semibold">{t.name}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{t.body}</p>
              </article>
            ))}
            <article className="flex flex-col justify-between gap-4 bg-[linear-gradient(135deg,hsl(188_86%_53%/0.12),hsl(158_64%_52%/0.06))] p-7">
              <Moon className="h-6 w-6 text-accent" strokeWidth={1.75} />
              <p className="font-display text-xl font-semibold leading-snug">
                Got an Oura ring? Import its data export file and your sleep, HRV and readiness sit alongside everything else.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="border-t border-border/60 bg-card/30">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="flex flex-col gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Built private</span>
            <h2 className="font-display text-4xl font-bold">Health data belongs on the device that&apos;s in your pocket.</h2>
            <p className="text-muted-foreground">
              Lab PDFs are read on the phone and never uploaded. Reports and backups leave the phone only when you share them yourself.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {principles.map((p) => (
              <div key={p.title} className="flex flex-col gap-3 rounded-xl border border-border bg-background/70 p-6">
                <p.icon className="h-5 w-5 text-accent" strokeWidth={1.75} />
                <h3 className="font-semibold">{p.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
