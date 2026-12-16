import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import HeaderNav from "@/components/HeaderNav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NestSplit",
  description:
    "Compare apartments with your roommates and see what each person really pays.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f766e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line bg-white/80 backdrop-blur sticky top-0 z-10">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
              <span
                aria-hidden
                className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white"
              >
                N
              </span>
              NestSplit
            </Link>
            <HeaderNav />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>

        <footer className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-1 px-4 py-6 text-sm text-muted sm:flex-row sm:justify-between">
            <span>NestSplit: find a place, split it fairly.</span>
            <span className="font-medium text-foreground">Made for MIS325</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
