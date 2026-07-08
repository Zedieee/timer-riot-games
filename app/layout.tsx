import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Analytics } from '@vercel/analytics/react';
import AnnouncementBanner from "./components/AnnouncementBanner";
import EvadavInPage from "./components/EvadavInPage";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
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
        <meta name="theme-color" content="#000000" />
        <script 
          async 
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5585795767613821"
          crossOrigin="anonymous"
        />
      </head>
      <body
        className={`${inter.variable} font-sans antialiased bg-black text-[#F0E6D2]`}
        style={{ fontFamily: 'var(--font-inter), -apple-system, BlinkMacSystemFont, sans-serif' }}
      >
        <AnnouncementBanner />
        {children}
        <EvadavInPage />
        <Analytics />
      </body>
    </html>
  );
}
