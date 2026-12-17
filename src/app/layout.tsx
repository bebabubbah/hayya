import type { Metadata, Viewport } from "next";
import { Amiri, Fraunces, IBM_Plex_Sans_Arabic } from "next/font/google";
import localFont from "next/font/local";
import { langBootScript } from "@/lib/i18n";
import { AppShell } from "@/components/shell/AppShell";
import "leaflet/dist/leaflet.css";
import "./globals.css";

// App fonts from dafont, both under the SIL Open Font Licence (licence files next to them):
// Quicksand (Andrew Paglinawan) for text, Comfortaa (Johan Aakerlund) for headings. See README credits.
const quicksand = localFont({
  src: [
    { path: "./fonts/Quicksand_Light.otf", weight: "300", style: "normal" },
    { path: "./fonts/Quicksand_Book.otf", weight: "400", style: "normal" },
    { path: "./fonts/Quicksand_Bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-quicksand",
  display: "swap",
});
const comfortaa = localFont({
  src: [
    { path: "./fonts/Comfortaa-Light.ttf", weight: "300", style: "normal" },
    { path: "./fonts/Comfortaa-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Comfortaa-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-comfortaa",
  display: "swap",
});
// The hayya wordmark keeps its own typefaces (brand): Fraunces, and Amiri for حيّا.
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], display: "swap", axes: ["SOFT", "opsz"] });
const amiri = Amiri({ variable: "--font-arabic-display", subsets: ["arabic"], weight: ["400", "700"], display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Hayya — Discover, create, gather", template: "%s · Hayya" },
  description:
    "Hayya connects people with the places, makers, events and each other in their community — and helps young people organise events with local businesses. Prototype focused on Al Dhafra, Abu Dhabi.",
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
    <html lang="en" dir="ltr" translate="no" suppressHydrationWarning className={`${quicksand.variable} ${comfortaa.variable} ${fraunces.variable} ${plexArabic.variable} ${amiri.variable} antialiased`}>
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
