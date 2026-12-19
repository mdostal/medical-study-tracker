import type { Metadata } from "next";
import localFont from "next/font/local";
import { ThemeProvider } from "next-themes";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/geist.woff2",
  variable: "--font-geist-sans",
});

const geistMono = localFont({
  src: "./fonts/geist-mono.woff2",
  variable: "--font-geist-mono",
});

// Absolute URLs throughout (not metadataBase + relative paths) -- this app
// runs behind next.config.ts's basePath ("/study-tracker") AND is reachable
// at two different origins (the raw Vercel URL and the tools.mdostal.com
// multi-zone mount); hardcoding the canonical public URL here sidesteps any
// ambiguity in how those two mechanisms would otherwise combine, matching
// the same explicit-absolute-URL approach already used in docs/index.html's
// (GitHub Pages) OG tags.
const SITE_URL = "https://tools.mdostal.com/study-tracker";
const TITLE = "Medical Study Tracker";
const DESCRIPTION =
  "Ranks paid clinical-trial studies by net cash kept, cash velocity, and downtime.";

export const metadata: Metadata = {
  icons: {
    icon: [
      { url: "/study-tracker/mark.svg", type: "image/svg+xml" },
      { url: "/study-tracker/icon-32.png", sizes: "32x32" },
      { url: "/study-tracker/icon-192.png", sizes: "192x192" },
    ],
  },
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: TITLE,
    type: "website",
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1440,
        height: 1024,
        alt: "Medical Study Tracker ranked table showing fictional paid clinical-trial studies sorted by net cash kept, cash velocity, and downtime rate",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE_URL}/og-image.png`],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <a className="skip" href="#content">Skip to content</a>
          <SiteNav />
          <div id="content" tabIndex={-1}>{children}</div>
          <SiteFooter />
        </ThemeProvider>
      </body>
    </html>
  );
}
