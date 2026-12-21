import ReadingPage from '@/app/components/ReadingPage';
import SideRailAds from '@/app/components/SideRailAds';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'Contact - LoL Season Timer',
  description: 'Get in touch with the LoL Season Timer team.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <div className="flex-1 bg-site-canvas">
      <SideRailAds />
      <ReadingPage kicker="EndOfSeasonTracker" title="Contact Us">
        <p className="mb-6 leading-relaxed text-site-muted">
          We&#39;d love to hear from you! Whether you have questions, suggestions, or found a bug, feel free
          to reach out.
        </p>

        <section>
          <h2>Email</h2>
          <div>
            <p className="text-site-muted">For general inquiries, feedback, or support:</p>
            <a
              href="mailto:contact@endofseasontracker.com"
              className="text-site-text underline decoration-site-accent/50 underline-offset-4 hover:decoration-site-accent"
            >
              contact@endofseasontracker.com
            </a>
          </div>
        </section>

        <section>
          <h2>Bug Reports</h2>
          <div>
            <p className="text-site-muted">
              Found an issue? Let us know with as much detail as possible including:
            </p>
            <ul className="mt-2 space-y-1 text-site-muted">
              <li>What you were trying to do</li>
              <li>What happened instead</li>
              <li>Your browser and device type</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Feature Requests</h2>
          <div>
            <p className="text-site-muted">
              Have an idea to improve LoL Season Timer? We&#39;re always looking for ways to make the tool
              more useful for the League of Legends community.
            </p>
          </div>
        </section>

        <p className="mt-8 text-sm text-site-dim">
          We typically respond within 24-48 hours. Please note that we&#39;re a small team and may take longer
          during busy periods.
        </p>
      </ReadingPage>
    </div>
  );
}
