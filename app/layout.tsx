import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import { Analytics } from '@vercel/analytics/react';
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "LoL Ranked Season Timer - When Does the Current League of Legends Season End?",
  description: "Live countdown timer for the current League of Legends ranked season. See exactly when the season and each split end so you know how long you have left for rewards.",
  keywords: [
    "League of Legends",
    "LoL season end",
    "LoL timer",
    "League season 2026",
    "Season 15 2026",
    "LoL Split 1 2026",
    "LoL Split 2 2026",
    "LoL Split 3 2026",
    "ranked season end",
    "LoL countdown",
    "season end rewards",
    "League of Legends timer",
    "when does LoL season end",
    "when does LoL split 1 end",
    "when does LoL split 2 end",
    "when does LoL split 3 end",
  ],
  authors: [{ name: "LoL Timer" }],
  openGraph: {
    title: "LoL Ranked Season Timer - When Does the Current League Season End?",
    description: "Live countdown timer showing exactly when the current League of Legends ranked season and its splits end. Never miss ranked rewards!",
    type: "website",
    locale: "en_US",
    siteName: "LoL Timer",
  },
  twitter: {
    card: "summary_large_image",
    title: "LoL Ranked Season Timer - Countdown to Season & Split End",
    description: "Track when the current League of Legends ranked season and each split end with our live countdown timer. Get your ranked rewards!",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  alternates: {
    canonical: "https://endofseasontracker.com/",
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
        <Script
          id="monetag-vignette"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "(function(s){s.dataset.zone='10570793',s.src='https://gizokraijaw.net/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))",
          }}
        />
        <script>(function(s){s.dataset.zone='10570793',s.src='https://gizokraijaw.net/vignette.min.js'})([document.documentElement, document.body].filter(Boolean).pop().appendChild(document.createElement('script')))</script>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
