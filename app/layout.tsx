import type { Metadata } from "next";
import { Instrument_Serif, Outfit } from "next/font/google";
import { Analytics } from '@vercel/analytics/react';
import AnnouncementBanner from "./components/AnnouncementBanner";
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

export const metadata: Metadata = {
  title: "LoL Ranked Season End Countdown (2026) – Exact Reset Timer",
  description: "When does the League of Legends ranked season end? Check the live countdown for the season and every split, see your time left before the ranked reset, and plan rewards.",
  keywords: [
    "League of Legends",
    "LoL season end countdown",
    "League ranked reset time",
    "League season 2026",
    "Season 15 reset",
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
    title: "LoL Ranked Season End Countdown (2026) – Exact Reset Timer",
    description: "Live countdown showing when the current League of Legends ranked season and every split ends. Exact reset time plus rewards and FAQ.",
    type: "website",
    locale: "en_US",
    siteName: "LoL Timer",
  },
  twitter: {
    card: "summary_large_image",
    title: "LoL Ranked Season End Countdown (2026) – Exact Reset Timer",
    description: "Track when the League of Legends ranked season and each split ends with a live countdown. See the exact reset time and rewards.",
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
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#090B10" />
        <script 
          async 
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5585795767613821"
          crossOrigin="anonymous"
        />
      </head>
      <body
        className={`${outfit.variable} ${display.variable} antialiased bg-[#090B10] text-[#EDE8DC]`}
      >
        <AnnouncementBanner />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
