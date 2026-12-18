"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";

const destinations = [
  ["/", "Rankings"],
  ["/chase", "Applications"],
  ["/networks", "Networks"],
  ["/about", "Method"],
  ["/resources", "Resources"],
  ["/disclaimer", "Disclaimer"],
];

// On narrow screens the last three destinations move into a "More" menu so the header is one row of links.
const PRIMARY = 3;

export function SiteNav() {
  const pathname = usePathname();
  const more = useRef<HTMLDetailsElement>(null);
  useEffect(() => more.current?.removeAttribute("open"), [pathname]);
  const link = ([href, label]: string[], secondary = false) => (
    <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={secondary ? "secondary" : undefined}>
      {label}
    </Link>
  );
  return (
    <header className="masthead">
      <nav aria-label="Main" className="shell">
        <Link className="wordmark" href="/">
          <Image src="/study-tracker/mark.svg" unoptimized width={34} height={34} alt="" />
          Medical Study Tracker
        </Link>
        <div className="destinations">
          {destinations.map((d, i) => link(d, i >= PRIMARY))}
          <details
            className="more-menu"
            ref={more}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                more.current?.removeAttribute("open");
                more.current?.querySelector("summary")?.focus();
              }
            }}
          >
            <summary aria-label="More pages">More</summary>
            <div>{destinations.slice(PRIMARY).map((d) => link(d))}</div>
          </details>
        </div>
        <ThemeToggle />
      </nav>
    </header>
  );
}
