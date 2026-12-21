import ReadingPage from '@/app/components/ReadingPage';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'Terms of Service - LoL Season Timer',
  description: 'Terms of Service for LoL Season Timer. Read our terms and conditions.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <div className="flex-1 bg-site-canvas">
      <ReadingPage kicker="Site policies" title="Terms of Service" subtitle="Last updated: December 21, 2025">
        <section>
          <h2>Agreement to Terms</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              By accessing and using LoL Season Timer (&quot;the Service&quot;), you agree to be bound by
              these Terms of Service. If you do not agree to these terms, please do not use our Service.
            </p>
          </div>
        </section>

        <section>
          <h2>Use of Service</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              LoL Season Timer provides a countdown timer and information related to League of Legends ranked
              seasons. You agree to use this Service only for lawful purposes and in accordance with these
              Terms.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">You may not:</p>
            <ul className="space-y-2">
              <li>Use the Service in any way that violates applicable laws or regulations</li>
              <li>Attempt to interfere with or disrupt the Service or servers</li>
              <li>Use automated systems to access the Service without permission</li>
              <li>Reproduce, duplicate, or copy any part of the Service without authorization</li>
              <li>Use the Service to transmit malware, viruses, or harmful code</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Intellectual Property</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              The Service and its original content, features, and functionality are owned by LoL Season Timer
              and are protected by international copyright, trademark, and other intellectual property laws.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              League of Legends, LoL, Riot Games, and all associated logos and trademarks are property of Riot
              Games, Inc. LoL Season Timer is not affiliated with, endorsed by, or officially connected to
              Riot Games, Inc.
            </p>
          </div>
        </section>

        <section>
          <h2>Accuracy of Information</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              We strive to provide accurate information regarding League of Legends season dates and timing.
              However, season dates are subject to change by Riot Games. We are not responsible for any
              consequences resulting from inaccurate information or changes made by Riot Games after we update
              our data. Always verify critical dates with official Riot Games sources.
            </p>
          </div>
        </section>

        <section>
          <h2>Third-Party Services</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              Our Service may contain links to third-party websites or services that are not owned or
              controlled by LoL Season Timer. We have no control over, and assume no responsibility for, the
              content, privacy policies, or practices of any third-party websites or services.
            </p>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              Third-party services we use include:
            </p>
            <ul className="space-y-2 mt-3">
              <li>Google AdSense for advertisements</li>
              <li>Vercel for hosting and analytics</li>
              <li>Supabase for data storage</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Disclaimer of Warranties</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem] mb-4">
              The Service is provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without
              warranties of any kind, either express or implied. We do not warrant that:
            </p>
            <ul className="space-y-2">
              <li>The Service will function uninterrupted or error-free</li>
              <li>Defects will be corrected</li>
              <li>The Service is free from viruses or harmful components</li>
              <li>The results obtained from using the Service will be accurate or reliable</li>
            </ul>
          </div>
        </section>

        <section>
          <h2>Limitation of Liability</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              In no event shall LoL Season Timer, its directors, employees, partners, agents, suppliers, or
              affiliates be liable for any indirect, incidental, special, consequential, or punitive damages,
              including loss of profits, data, use, or other intangible losses, resulting from your access to
              or use of or inability to access or use the Service.
            </p>
          </div>
        </section>

        <section>
          <h2>Advertising</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              We use Google AdSense to display advertisements on our Service. These advertisements are
              delivered by Google and may be targeted based on your browsing history and interests. We do not
              control the content of these advertisements. For information about how Google uses your data,
              please visit the Google Privacy Policy.
            </p>
          </div>
        </section>

        <section>
          <h2>Changes to Terms</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              We reserve the right to modify or replace these Terms at any time at our sole discretion. If a
              revision is material, we will update the &quot;Last updated&quot; date at the top of this page.
              Your continued use of the Service after any changes constitutes acceptance of those changes.
            </p>
          </div>
        </section>

        <section>
          <h2>Governing Law</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              These Terms shall be governed and construed in accordance with applicable laws, without regard
              to its conflict of law provisions. Your use of the Service may also be subject to other local,
              state, national, or international laws.
            </p>
          </div>
        </section>

        <section>
          <h2>Contact Us</h2>
          <div>
            <p className="text-site-muted leading-relaxed text-[0.9375rem]">
              If you have any questions about these Terms of Service, please{' '}
              <Link href="/contact" className="text-site-info hover:underline">
                contact us
              </Link>
              .
            </p>
          </div>
        </section>
      </ReadingPage>
    </div>
  );
}
