import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import Link from "next/link";
import { Analytics } from "@/components/analytics";
import { DirectoryFootnote } from "@/components/directory-footnote";
import { LiveCount } from "@/components/live-count";
import { LogoMark } from "@/components/logo-mark";
import { SITE_NAME, SITE_URL } from "@/lib/config";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument" });

const description =
  "Eight new indie tools go head to head every day. Vote for your favorite before midnight UTC, no login needed.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME}: 8 new tools, one winner, every day`, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { siteName: SITE_NAME, type: "website", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="bg-ink sr-only rounded px-3 py-2 text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10"
        >
          Skip to content
        </a>
        <header className="border-line border-b">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="font-display flex items-center gap-2 text-xl font-bold tracking-tight">
              <LogoMark className="size-8" />
              {SITE_NAME}
            </Link>
            <div className="flex items-center gap-4 sm:gap-6">
              <LiveCount className="hidden md:flex" />
              <Link href="/account" className="py-2 text-sm font-medium hover:underline underline-offset-4">
                Account
              </Link>
              <Link href="/submit" className="btn btn-primary min-h-10 gap-0 px-4 text-sm">
                Submit<span className="max-sm:sr-only">&nbsp;Your Tool</span>
              </Link>
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6">
          {children}
        </main>
        <footer className="border-line text-muted mt-20 border-t">
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
            <div className="flex flex-wrap justify-between gap-x-8 gap-y-2 text-sm">
              <p>Every listing is reviewed by a person.</p>
              <nav aria-label="Footer" className="flex gap-6">
                <Link href="/submit" className="hover:text-ink underline underline-offset-4">
                  Submit a tool
                </Link>
                <a href="/llms.txt" className="hover:text-ink underline underline-offset-4">
                  For AI assistants
                </a>
              </nav>
            </div>
            <DirectoryFootnote />
          </div>
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
