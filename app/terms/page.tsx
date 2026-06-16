import Link from 'next/link';
import Navigation from '../components/Navigation';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'Terms of Service - LoL Season Timer',
  description: 'Terms of Service for LoL Season Timer. Read our terms and conditions.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />

      <main className="max-w-[1200px] mx-auto px-8 py-16">
        <h1 className="text-5xl font-bold text-[#F0E6D2] mb-3 tracking-tight">Terms of Service</h1>
        <p className="text-[#5B5A56] text-sm mb-12">Last updated: December 21, 2025</p>

        <div className="space-y-8">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Agreement to Terms</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              By accessing and using LoL Season Timer ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our Service.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Use of Service</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              LoL Season Timer provides a countdown timer and information related to League of Legends ranked seasons. You agree to use this Service only for lawful purposes and in accordance with these Terms.
            </p>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              You may not:
            </p>
            <ul className="space-y-2">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Use the Service in any way that violates applicable laws or regulations</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Attempt to interfere with or disrupt the Service or servers</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Use automated systems to access the Service without permission</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Reproduce, duplicate, or copy any part of the Service without authorization</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Use the Service to transmit malware, viruses, or harmful code</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Intellectual Property</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              The Service and its original content, features, and functionality are owned by LoL Season Timer and are protected by international copyright, trademark, and other intellectual property laws.
            </p>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              League of Legends, LoL, Riot Games, and all associated logos and trademarks are property of Riot Games, Inc. LoL Season Timer is not affiliated with, endorsed by, or officially connected to Riot Games, Inc.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Accuracy of Information</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              We strive to provide accurate information regarding League of Legends season dates and timing. However, season dates are subject to change by Riot Games. We are not responsible for any consequences resulting from inaccurate information or changes made by Riot Games after we update our data. Always verify critical dates with official Riot Games sources.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Third-Party Services</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              Our Service may contain links to third-party websites or services that are not owned or controlled by LoL Season Timer. We have no control over, and assume no responsibility for, the content, privacy policies, or practices of any third-party websites or services.
            </p>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              Third-party services we use include:
            </p>
            <ul className="space-y-2 mt-3">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Google AdSense for advertisements</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Vercel for hosting and analytics</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Supabase for data storage</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Disclaimer of Warranties</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              The Service is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, either express or implied. We do not warrant that:
            </p>
            <ul className="space-y-2">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">The Service will function uninterrupted or error-free</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Defects will be corrected</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">The Service is free from viruses or harmful components</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">The results obtained from using the Service will be accurate or reliable</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Limitation of Liability</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              In no event shall LoL Season Timer, its directors, employees, partners, agents, suppliers, or affiliates be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, use, or other intangible losses, resulting from your access to or use of or inability to access or use the Service.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Advertising</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              We use Google AdSense to display advertisements on our Service. These advertisements are delivered by Google and may be targeted based on your browsing history and interests. We do not control the content of these advertisements. For information about how Google uses your data, please visit the Google Privacy Policy.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Changes to Terms</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              We reserve the right to modify or replace these Terms at any time at our sole discretion. If a revision is material, we will update the "Last updated" date at the top of this page. Your continued use of the Service after any changes constitutes acceptance of those changes.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Governing Law</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              These Terms shall be governed and construed in accordance with applicable laws, without regard to its conflict of law provisions. Your use of the Service may also be subject to other local, state, national, or international laws.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Contact Us</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              If you have any questions about these Terms of Service, please <Link href="/contact" className="text-[#0BC6E3] hover:underline">contact us</Link>.
            </p>
          </section>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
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
