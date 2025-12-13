import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Analytics } from '@vercel/analytics/react';
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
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
        <link rel="canonical" href="https://endofseasontracker.com/" />
        <script 
          async 
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5585795767613821"
          crossOrigin="anonymous"
        />
        <script 
          src="https://quge5.com/88/tag.min.js" 
          data-zone="192797" 
          async 
          data-cfasync="false"
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js', { scope: '/' })
                  .then(function(registration) {
                    console.log('Monetag Service Worker registered:', registration);
                  })
                  .catch(function(error) {
                    console.log('Monetag Service Worker registration failed:', error);
                  });
              }
            `
          }}
        />
      </head>
      <body
        className={`${inter.variable} font-sans antialiased bg-black text-[#F0E6D2]`}
        style={{ fontFamily: 'var(--font-inter), -apple-system, BlinkMacSystemFont, sans-serif' }}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
