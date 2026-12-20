import type { Metadata } from "next";
import { Instrument_Serif, Outfit } from "next/font/google";
import { Analytics } from '@vercel/analytics/react';
import AnnouncementBanner from "./components/AnnouncementBanner";
import { SiteThemeSync } from './components/SiteTheme';
import { THEME_BOOT_SCRIPT, THEME_CHROME_COLORS } from '@/lib/site-theme';
import { SITE_NAME, SITE_URL, shareImage } from "@/lib/seo/site";
import legacyTokens from './design-system/competitive-legacy.module.css';
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const display = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const defaultTitle = "LoL Season Timer – Ranked Season End Countdown";
const defaultDescription = "When does the League of Legends ranked season end? Check the live countdown for the season and every split, see your time left before the ranked reset, and plan rewards.";
const defaultImage = shareImage(defaultTitle);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: defaultTitle,
  description: defaultDescription,
  keywords: [
    "League of Legends",
    "LoL season end countdown",
    "League ranked reset time",
    "LoL Split 1 end",
    "LoL Split 2 end",
    "LoL Split 3 end",
    "ranked season end",
    "LoL ranked reset",
    "League timer",
    "when does LoL season end",
    "when does LoL split end",
    "LoL reset countdown",
  ],
  authors: [{ name: "LoL Timer" }],
  openGraph: {
    title: defaultTitle,
    description: "Live countdown showing when the current League of Legends ranked season and every split ends. Exact reset time plus rewards and FAQ.",
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    images: [{ url: defaultImage, width: 1200, height: 630, alt: defaultTitle }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: "Track when the League of Legends ranked season and each split ends with a live countdown. See the exact reset time and rewards.",
    images: [defaultImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  verification: {
    google: "-WcXmLs8DxiOvM5H1WY9jhL7SAWVJirV7Unl57SpluM",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={legacyTokens.scope} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta id="site-theme-color" name="theme-color" content={THEME_CHROME_COLORS.dark} suppressHydrationWarning />
        <script id="site-theme-init" dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <script 
          async 
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5585795767613821"
          crossOrigin="anonymous"
        />
      </head>
      <body
        className={`${outfit.variable} ${display.variable} antialiased`}
      >
        <SiteThemeSync />
        <AnnouncementBanner />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
