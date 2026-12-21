import ReadingPage from '@/app/components/ReadingPage';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'Privacy Policy - LoL Season Timer',
  description: 'Privacy policy for LoL Season Timer. Learn how we protect your data.',
  path: '/privacy',
});

export default function PrivacyPage() {
  return (
    <div className="flex-1 bg-site-canvas">
      <ReadingPage kicker="Site policies" title="Privacy Policy" subtitle="Last updated: November 18, 2025">
        <section>
          <h2>Introduction</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              At LoL Season Timer, we respect your privacy. This policy explains how we collect and use
              information when you visit our website.
            </p>
          </div>
        </section>

        <section>
          <h2>Information We Collect</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              We automatically collect certain information when you visit:
            </p>
            <ul className="space-y-2 mb-4">
              <li>Browser type and version</li>
              <li>Device type and operating system</li>
              <li>Pages visited and time spent</li>
              <li>IP address (anonymized)</li>
            </ul>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              We do not require accounts or collect personal information to use LoL Season Timer.
            </p>
          </div>
        </section>

        <section>
          <h2>How We Use Information</h2>
          <div>
            <ul className="space-y-2">
              <li>Provide and maintain our service</li>
              <li>Improve user experience</li>
              <li>Analyze usage patterns</li>
              <li>Detect and prevent technical issues</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Cookies</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">We use cookies for:</p>
            <div className="space-y-4">
              <div>
                <strong className="text-site-text font-semibold">Essential Cookies:</strong>
                <span className="text-site-muted text-[0.9375rem]"> Required for basic functionality</span>
              </div>
              <div>
                <strong className="text-site-text font-semibold">Analytics:</strong>
                <span className="text-site-muted text-[0.9375rem]">
                  {' '}
                  We use Vercel Analytics for anonymous usage data
                </span>
              </div>
              <div>
                <strong className="text-site-text font-semibold">Advertising:</strong>
                <span className="text-site-muted text-[0.9375rem]">
                  {' '}
                  Google AdSense may use cookies for ads. You can opt out at{' '}
                </span>
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-site-info hover:underline"
                >
                  Google&apos;s Ads Settings
                </a>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2>Third-Party Services</h2>
          <div>
            <div className="space-y-4">
              <div>
                <p className="font-semibold text-site-text mb-1">Vercel (Hosting & Analytics)</p>
                <p className="text-site-muted text-[0.9375rem]">
                  Our website is hosted on Vercel. Learn more:{' '}
                  <a
                    href="https://vercel.com/legal/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-site-info hover:underline"
                  >
                    Vercel Privacy Policy
                  </a>
                </p>
              </div>
              <div>
                <p className="font-semibold text-site-text mb-1">Google AdSense</p>
                <p className="text-site-muted text-[0.9375rem]">
                  We display ads via Google AdSense. Learn more:{' '}
                  <a
                    href="https://policies.google.com/privacy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-site-info hover:underline"
                  >
                    Google Privacy Policy
                  </a>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2>Your Rights</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-3">You have the right to:</p>
            <ul className="space-y-2">
              <li>Access your data</li>
              <li>Request data deletion</li>
              <li>Opt out of cookies (except essential ones)</li>
              <li>Object to data processing</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Children&#39;s Privacy</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              LoL Season Timer is not intended for children under 13. We do not knowingly collect information
              from children under 13.
            </p>
          </div>
        </section>

        <section>
          <h2>Contact</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              Questions about this policy?{' '}
              <Link href="/contact" className="text-site-info hover:underline">
                Contact us
              </Link>
              .
            </p>
          </div>
        </section>
      </ReadingPage>
    </div>
  );
}
