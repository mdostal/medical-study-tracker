import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About — Medical Study Tracker",
  description:
    "How the ranking actually works: net cash kept, cash velocity, downtime, and the gates that keep it honest.",
};

export default function AboutPage() {
  return (
    <main className="shell reading space-y-6">
      <header>
        <h1>How rankings work</h1>
        <p>Estimates help compare the money and time involved. A clinic must confirm eligibility, risks and actual pay.</p>
      </header>
      <section className="space-y-3">
        <h2>Three ways to compare</h2>
        <p><b>Net kept</b> subtracts estimated travel and backup care from gross pay in US dollars. It does not include taxes.</p>
        <p><b>Cash velocity</b> divides net pay by days to payment, then multiplies by 30. This monthly rate compares payment speed. It is not recurring income.</p>
        <p><b>Downtime rate</b> divides net pay by committed days, including stays and a weighted allowance for follow-up visits.</p>
        <p>The score scales each measure against the current matches, applies your relative weights and discounts harder stays. <a href="https://github.com/mdostal/medical-study-tracker/blob/main/lib/scoring.ts">Read the scoring code</a>.</p>
      </section>
      <section className="space-y-3">
        <h2>Why studies move or disappear</h2>
        <p>Published age, sex, BMI, smoking and special requirements affect matches. Your maximum stay can exclude a study. Check Excluded studies for the reason.</p>
        <p>A recognized home city helps estimate driving versus flying. Without one, the estimate assumes flights. Care costs apply only when you turn them on. Choose cities with free coverage in Edit profile.</p>
        <p>Listings refresh daily. Check uncertain dates with the <Link href="/networks">network</Link>. Your private call confirmations update your estimates. <Link href="/resources">Community reports</Link> show agreement or disputes separately.</p>
      </section>
      <section className="space-y-3">
        <h2>What leaves this device</h2>
        <p>No account is required. Profile edits, applications and notes save in this browser. Clearing site data removes them. Other people using this browser profile may see them.</p>
        <p>Sharing puts profile and cost settings in a link. Looking up a listing sends its URL to the server. Submitting a correction publishes the field and any note in a GitHub issue.</p>
      </section>
      <section className="space-y-2 rounded-xl border bg-card p-5">
        <h2 className="text-base font-semibold tracking-tight">
          Support this project
        </h2>
        <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Free and open source, always. A few ways to help — or just say hi:
        </p>
        <ul className="max-w-[70ch] list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            <strong className="text-foreground">Use it, star it, file an issue.</strong> Honestly
            the best support an open-source project can get.
          </li>
          <li>
            <strong className="text-foreground">Hire me.</strong> I do fractional-CTO and
            consulting work — fixing and scaling tech stacks. &rarr;{" "}
            <a
              href="https://mdostal.com/contact"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
            >
              mdostal.com/contact
            </a>
          </li>
          <li>
            <a
              href="https://www.buymeacoffee.com/mdostal"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
            >
              Buy me a coffee
            </a>{" "}
            if it saved you time.
          </li>
          <li>
            <strong className="text-foreground">More tools like this</strong> &rarr;{" "}
            <a
              href="https://tools.mdostal.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
            >
              tools.mdostal.com
            </a>
          </li>
          <li>
            <strong className="text-foreground">Life outside the terminal</strong> &rarr;{" "}
            <a
              href="https://life.mdostal.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
            >
              life.mdostal.com
            </a>
          </li>
          <li>
            <strong className="text-foreground">
              What we&apos;re building at Firefly Events
            </strong>{" "}
            — event discovery, 8,000+ events/day from 7+ sources &rarr;{" "}
            <a
              href="https://ff.events"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
            >
              ff.events
            </a>
          </li>
        </ul>
        <p className="max-w-[70ch] text-sm leading-relaxed text-muted-foreground">
          Always up for a conversation if any of it&apos;s useful to you.
        </p>
      </section>

      <p className="pt-4 text-xs text-muted-foreground">
        See also:{" "}
        <Link
          href="/resources"
          className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
        >
          Resources
        </Link>{" "}
        ·{" "}
        <Link
          href="/disclaimer"
          className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
        >
          Disclaimer
        </Link>{" "}
        ·{" "}
        <a
          href="https://github.com/mdostal/medical-study-tracker"
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-muted-foreground/40 underline-offset-2 hover:text-foreground"
        >
          Source (MIT licensed)
        </a>
      </p>
    </main>
  );
}
