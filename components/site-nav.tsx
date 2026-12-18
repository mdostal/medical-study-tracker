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

export function SiteNav() {
  const pathname = usePathname();
  const list = useRef<HTMLDivElement>(null);
  // On narrow screens the links scroll sideways; keep the current page in view.
  useEffect(() => {
    const current = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (current && list.current) {
      list.current.scrollLeft = current.offsetLeft - (list.current.clientWidth - current.offsetWidth) / 2;
    }
  }, [pathname]);
  return (
    <header className="masthead">
      <nav aria-label="Main" className="shell">
        <Link className="wordmark" href="/">
          <Image src="/study-tracker/mark.svg" unoptimized width={34} height={34} alt="" />
          Medical Study Tracker
        </Link>
        <div className="destinations" ref={list}>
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
