import type { Metadata, Viewport } from "next";
import { Amiri, Fraunces, IBM_Plex_Sans_Arabic, Manrope } from "next/font/google";
import { langBootScript } from "@/lib/i18n";
import { AppShell } from "@/components/shell/AppShell";
import "leaflet/dist/leaflet.css";
import "./globals.css";

// The app's original fonts: Manrope for text, Fraunces for headings (and the wordmark).
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
// The hayya wordmark keeps its own typefaces (brand): Fraunces, and Amiri for حيّا.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], display: "swap", axes: ["SOFT", "opsz"] });
const amiri = Amiri({ variable: "--font-arabic-display", subsets: ["arabic"], weight: ["400", "700"], display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Hayya — Discover, create, gather", template: "%s · Hayya" },
  description:
    "Hayya connects people with the places, makers, events and each other in their community — and helps young people organise events with local businesses. Prototype for the UAE, started in Al Dhafra, Abu Dhabi.",
  applicationName: "Hayya",
  appleWebApp: { capable: true, title: "Hayya", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f0",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" dir="ltr" translate="no" suppressHydrationWarning className={`${manrope.variable} ${fraunces.variable} ${plexArabic.variable} ${amiri.variable} antialiased`}>
      <head>
        {/* Hayya has its own English/Arabic switch; stop browsers from machine-translating it on top. */}
        <meta name="google" content="notranslate" />
        <script dangerouslySetInnerHTML={{ __html: langBootScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
