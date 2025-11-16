import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from '@vercel/analytics/react';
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
  title: "LoL Season 2025 Timer - When Does League of Legends Season End?",
  description: "Live countdown timer for League of Legends Season 2025. Track exactly when the ranked season ends to get your rewards. Real-time updates for LoL season end date.",
  keywords: [
    "League of Legends",
    "LoL season end",
    "LoL timer",
    "League season 2025",
    "ranked season end",
    "LoL countdown",
    "season end rewards",
    "League of Legends timer",
    "when does LoL season end",
    "LoL season 2025",
  ],
  authors: [{ name: "LoL Timer" }],
  openGraph: {
    title: "LoL Season 2025 Timer - When Does League Season End?",
    description: "Live countdown timer showing exactly when League of Legends Season 2025 ends. Never miss ranked rewards!",
    type: "website",
    locale: "en_US",
    siteName: "LoL Timer",
  },
  twitter: {
    card: "summary_large_image",
    title: "LoL Season 2025 Timer - Countdown to Season End",
    description: "Track when League of Legends Season 2025 ends with our live countdown timer. Get your ranked rewards!",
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
    google: "your-google-verification-code", // Agregar después en Search Console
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
        <meta name="theme-color" content="#0f172a" />
        <link rel="icon" href="/logo.png" />
        <link rel="canonical" href="https://timer-riot-games.vercel.app/" />
        <script 
          async 
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5585795767613821"
          crossOrigin="anonymous"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
