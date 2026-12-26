import type { Metadata } from "next";

import { CmsBlocks } from "@/components/cms/cms-blocks";
import { APP_LOCK, NEWSLETTER_EMAIL, SUPPORT_EMAIL } from "@/lib/copy";

export const metadata: Metadata = {
  title: "Privacy & terms",
  description: "What Vital Baselines stores, what it sends, and the terms for using it.",
};

const updated = "December 14, 2026";

function Block({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border/60 py-10">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <div className="mt-4 flex flex-col gap-4 leading-relaxed text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-20">
      <span className="font-mono text-xs uppercase tracking-[0.2em] text-sub">Last updated {updated}</span>
      <h1 className="mt-3 font-display text-5xl font-bold">Privacy &amp; terms</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
        Vital Baselines is built to keep your health records on your phone. This page explains exactly what the app stores, the little it sends, and the terms for using it.
      </p>

      <Block id="summary" title="The short version">
        <ul className="list-disc space-y-2 pl-5">
          <li>Everything you enter is stored only on your device. There is no account and no cloud copy.</li>
          <li>Your health entries, lab results, notes and reports are never sent to us or anyone else.</li>
          <li>The app sends no usage analytics. The one exception is Scan label on Android, where Google&apos;s ML Kit, built into the app, sends Google usage and performance metrics.</li>
          <li>We don&apos;t sell data, show ads or share data with advertisers.</li>
          <li>This website has a sign-in for our own team only. It never sees anything you record in the app.</li>
        </ul>
      </Block>

      <Block id="stored" title="What stays on your device">
        <p>
          Everything you type or import is saved in the app&apos;s private storage on your phone: profiles, vitals, weight, sleep, fasting and meal timing, nutrition and hydration, journal entries and tags, lab results, medications, conditions, vision prescriptions, clinician contacts, reminders, and data imported from an Oura export file.
        </p>
        <p>
          <strong>Lab report import</strong> reads pasted text or a text-based PDF on the phone. The file is not uploaded anywhere.
        </p>
        <p>
          <strong>Oura import</strong> reads a data export file you choose from your device. The app does not connect to an Oura account.
        </p>
        <p>
          Deleting the app removes this data. The app also offers a full delete that erases all of it after you confirm.
        </p>
      </Block>

      <Block id="leaves" title="When data leaves your phone">
        <p>Health data leaves your phone only when you send it yourself:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>PDF reports.</strong> The report is generated on the phone. It goes where you send it through the system share sheet, for example to email, Files or a printer.
          </li>
          <li>
            <strong>Backups and transfers.</strong> A backup file is created on the phone and saved or shared wherever you choose, to restore later or move to a new phone.
          </li>
        </ul>
        <p>Once you share a file, the app or service you send it to handles it under its own privacy terms.</p>
      </Block>

      <Block id="analytics" title="Usage analytics">
        <p>
          Since v0.8.1-alpha, Vital Baselines sends no usage analytics of its own. It does not record which screens you open or how often you use it, and nothing is sent to us or to Newly (newly.app), the platform the app is built on. Earlier alpha builds sent anonymous usage events with no health data; that has been turned off.
        </p>
        <p>
          <strong>Scan label on Android.</strong> Reading a food label photo on Android uses Google&apos;s ML Kit, which is built into the app and reads the text on your phone. Under Google&apos;s terms, ML Kit sends Google usage and performance metrics: device and app details, an install identifier, how long reading took, the photo&apos;s size and format, and error codes. Google&apos;s published list of what it collects does not include the photo or the text it reads. On iPhone, Scan label uses Apple&apos;s built-in Vision framework. If you never use Scan label, ML Kit sends nothing.
        </p>
      </Block>

      <Block id="website" title="This website">
        <p>
          The website loads its page text, download links and logos from a Supabase database we control, so the team can update the site without a new release. Visitors don&apos;t sign in, and the site sets no advertising or tracking cookies.
        </p>
        <p>
          <strong>Team sign-in.</strong> A sign-in page lets the people who edit the site (owners, IT and developers) log in. Their email address and sign-in session are handled by Supabase. Only those accounts can change the website.
        </p>
        <p>
          <strong>Separate from the app.</strong> The Vital Baselines app does not connect to this database or to any server of ours. It has no accounts and never signs in, and nothing you record in it reaches the website.
        </p>
      </Block>

      <Block id="permissions" title="Permissions">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>App lock.</strong> {APP_LOCK} The check runs on your device through the system, and the app never sees or stores biometric data.
          </li>
          <li>
            <strong>Files</strong> are only accessed when you choose a lab report, Oura export or backup file to open.
          </li>
          <li>
            <strong>Backups and exports.</strong> Export and share buttons ask for your face, fingerprint or device passcode first. The exported JSON and CSV files themselves are not encrypted — anyone who can open the file can read it. Keep exported backups somewhere only you can access, and delete them when you no longer need them.
          </li>
        </ul>
      </Block>

      <Block id="emails" title="Emails you send us">
        <p>
          Messages to <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary hover:underline">{SUPPORT_EMAIL}</a> are handled as support requests and used only to answer you. Please don&apos;t send lab reports, screenshots of results or other health records. Describe the issue and use Copy diagnostic info in Settings &gt; Feedback, which includes no health values.
        </p>
        <p>
          <strong>Newsletter.</strong> Subscriptions to Alpha &amp; Release Updates are handled through Buttondown, which stores your email address to send the updates. You can also subscribe by emailing <a href={`mailto:${NEWSLETTER_EMAIL}`} className="text-primary hover:underline">{NEWSLETTER_EMAIL}</a>. Every update includes an unsubscribe link.
        </p>
      </Block>

      <Block id="children" title="Children">
        <p>
          The app is not directed at children. A parent or guardian may keep a profile for a family member; that data stays on the device like everything else.
        </p>
      </Block>

      <Block id="terms" title="Terms of use">
        <p>
          <strong>Not medical advice.</strong> Vital Baselines is a personal record-keeping tool. It does not diagnose, treat or prevent any condition, and it doesn&apos;t recommend medications or doses. Reference ranges and flags come from what you enter or what your lab report printed. Always talk with a qualified clinician about your health, and call emergency services in an emergency.
        </p>
        <p>
          <strong>Check your entries.</strong> Imported lab values can be misread, especially from multi-column PDFs. Compare each value with the original report before relying on it.
        </p>
        <p>
          <strong>Your data, your responsibility.</strong> Because records exist only on your phone, losing or resetting the device without a backup means losing them. Keep backups and store shared reports securely.
        </p>
        <p>
          <strong>As is.</strong> The app is provided as is, without warranties of any kind. To the extent the law allows, we aren&apos;t liable for decisions made on the basis of information in the app or for lost data.
        </p>
        <p>
          <strong>Changes.</strong> If this policy changes, the updated version will be posted here with a new date.
        </p>
        <p>
          <strong>Contact.</strong> Questions about this policy: <a href={`mailto:${SUPPORT_EMAIL}`} className="text-primary hover:underline">{SUPPORT_EMAIL}</a>.
        </p>
      </Block>

      <CmsBlocks slug="/privacy" />
    </div>
  );
}
