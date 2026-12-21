import ReadingPage from '@/app/components/ReadingPage';
import SideRailAds from '@/app/components/SideRailAds';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'About LoL Season Timer',
  description:
    'Learn about LoL Season Timer and how we help League of Legends players track season end dates.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <div className="flex-1 bg-site-canvas">
      <SideRailAds />
      <ReadingPage kicker="EndOfSeasonTracker" title="About LoL Season Timer">
        <section>
          <h2>Our Mission</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              LoL Season Timer was created to help League of Legends players track exactly when the ranked
              season ends. We provide accurate, real-time countdown timers so players never miss important
              season deadlines.
            </p>
          </div>
        </section>

        <section>
          <h2>How to Use the Site</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-3">
              The homepage shows a live countdown to the official end of the current ranked season and each
              individual split. You can switch the focus of the timer between full season and splits, which
              helps you plan when to push hardest and when to take a break.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-3">
              The Tools section includes free calculators that turn your current rank, LP, winrate, and
              available time into concrete numbers: required games, estimated hours, and the daily pace. This
              is especially useful in the last weeks of the season when you need to know whether your target
              rank is still realistic.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              If you stream or create content, the embed configuration page lets you generate a lightweight
              browser source for OBS or your website that always shows an up-to-date countdown without manual
              edits. Our goal is to make season timing information easy to understand and easy to share.
            </p>
          </div>
        </section>

        <section>
          <h2>Who We Serve</h2>
          <div>
            <ul className="space-y-2">
              <li>Ranked players who need to track season end dates</li>
              <li>Content creators who want season countdown overlays</li>
              <li>LoL communities keeping members informed</li>
              <li>Casual players who don&#39;t want to miss rewards</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Disclaimer</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              LoL Season Timer is an independent fan-made project. We are not affiliated with, endorsed by, or
              officially connected to Riot Games, Inc. League of Legends and all related content are
              trademarks of Riot Games, Inc.
            </p>
          </div>
        </section>
      </ReadingPage>
    </div>
  );
}
