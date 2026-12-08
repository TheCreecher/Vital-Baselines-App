import { SUBSCRIBE_MAILTO, NEWSLETTER_EMAIL } from "@/lib/copy";

const COPY =
  "Updates on Vital Baselines as new information is released, progress toward the Google Play Store continues, and work moves toward a future iOS release. Unsubscribe anytime.";

export function NewsletterSignup({ compact = false }: { compact?: boolean }) {
  const formID = compact ? "bd-email-alpha" : "bd-email";
  return (
    <section
      aria-labelledby={`${formID}-title`}
      className={compact ? "rounded-2xl border border-border bg-card p-6" : "border-t border-border bg-card/50"}>
      <div className={compact ? "flex flex-col gap-4" : "mx-auto grid max-w-6xl gap-8 px-5 py-20 lg:grid-cols-[1fr_1fr] lg:items-center"}>
        <div className="flex flex-col gap-3">
          {compact ? null : <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Newsletter</span>}
          <h2 id={`${formID}-title`} className={compact ? "font-display text-xl font-semibold" : "font-display text-3xl font-bold sm:text-4xl"}>
            Alpha &amp; Release Updates
          </h2>
          <p className="leading-relaxed text-muted-foreground">{COPY}</p>
        </div>
        <div className="flex flex-col gap-3">
          <form
            action="https://buttondown.com/api/emails/embed-subscribe/vitalbaselines"
            method="post"
            className="embeddable-buttondown-form vb-newsletter-form">
            <label htmlFor={formID}>Enter your email</label>
            <input type="email" name="email" id={formID} placeholder="you@example.com" required />
            <input type="submit" value="Subscribe" />
            <p>
              <a href="https://buttondown.com/refer/vitalbaselines" target="_blank" rel="noopener noreferrer">
                Powered by Buttondown.
              </a>
            </p>
          </form>
          <p className="text-sm text-muted-foreground">
            Or email{" "}
            <a href={SUBSCRIBE_MAILTO} className="font-medium text-primary hover:underline">
              {NEWSLETTER_EMAIL}
            </a>{" "}
            with subject &quot;Subscribe&quot;.
          </p>
        </div>
      </div>
    </section>
  );
}
