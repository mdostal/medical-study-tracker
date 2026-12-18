"use client";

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

export function SiteNav() {
  const pathname = usePathname();
  return (
    <header className="masthead">
      <nav aria-label="Main" className="shell">
        <Link className="wordmark" href="/">
          <Image src="/study-tracker/mark.svg" unoptimized width={34} height={34} alt="" />
          Medical Study Tracker
        </Link>
        <div className="destinations">
          {destinations.map(([href, label]) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </div>
        <ThemeToggle />
      </nav>
    </header>
  );
}
