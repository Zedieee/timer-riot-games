import Link from 'next/link';
import Navigation from '../components/Navigation';
import SideRailAds from '../components/SideRailAds';
import SupportButton from '../components/SupportButton';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'About LoL Season Timer',
  description: 'Learn about LoL Season Timer and how we help League of Legends players track season end dates.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />
      <SideRailAds />

      <main className="max-w-4xl mx-auto px-6 sm:px-8 py-16">
        <h1 className="text-3xl font-bold text-[#F0E6D2] mb-10 tracking-tight">About LoL Season Timer</h1>

        <div className="space-y-6">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Our Mission</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              LoL Season Timer was created to help League of Legends players track exactly when the ranked season ends. We provide accurate, real-time countdown timers so players never miss important season deadlines.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">How to Use the Site</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-3">
              The homepage shows a live countdown to the official end of the current ranked season and each individual split. You can switch the focus of the timer between full season and splits, which helps you plan when to push hardest and when to take a break.
            </p>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-3">
              The Tools section includes free calculators that turn your current rank, LP, winrate, and available time into concrete numbers: required games, estimated hours, and a rough success probability. This is especially useful in the last weeks of the season when you need to know whether your target rank is still realistic.
            </p>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              If you stream or create content, the embed configuration page lets you generate a lightweight browser source for OBS or your website that always shows an up-to-date countdown without manual edits. Our goal is to make season timing information easy to understand and easy to share.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Who We Serve</h2>
            <ul className="space-y-2">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Ranked players who need to track season end dates</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Content creators who want season countdown overlays</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">LoL communities keeping members informed</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Casual players who don&#39;t want to miss rewards</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-8">
            <h2 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Disclaimer</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              LoL Season Timer is an independent fan-made project. We are not affiliated with, endorsed by, or officially connected to Riot Games, Inc. League of Legends and all related content are trademarks of Riot Games, Inc.
            </p>
          </section>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <div className="mb-4">
          <SupportButton />
        </div>
        <div className="flex justify-center gap-4 mb-2">
          <Link href="/privacy" className="hover:text-[#C8AA6E] transition-colors">Privacy Policy</Link>
          <span>•</span>
          <Link href="/terms" className="hover:text-[#C8AA6E] transition-colors">Terms of Service</Link>
        </div>
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
