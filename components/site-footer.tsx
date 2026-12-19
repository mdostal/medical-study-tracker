import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="shell flex flex-wrap justify-between gap-4 border-t py-7 text-sm text-muted-foreground">
      <p>Estimates only. Confirm risks, eligibility and payment with the site. <Link className="underline" href="/disclaimer">Disclaimer</Link></p>
      <div className="flex gap-4 underline">
        <Link href="/about">Method</Link>
        <Link href="/resources">Resources</Link>
        <a href="https://github.com/mdostal/medical-study-tracker">GitHub ↗</a>
      </div>
    </footer>
  );
}
