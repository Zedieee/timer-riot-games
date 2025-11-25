import Link from 'next/link';

export const metadata = {
  title: "Privacy Policy - LoL Season Timer",
  description: "Privacy policy for LoL Season Timer. Learn how we protect your data.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-black to-[#0A0E12]">
      <nav className="sticky top-0 z-50 border-b border-[rgba(200,170,110,0.12)] bg-black/80 backdrop-blur-xl">
        <div className="max-w-[1200px] mx-auto px-8 py-6 flex justify-between items-center">
          <Link href="/" className="text-lg font-extrabold tracking-tight text-[#C8AA6E] hover:opacity-80 transition-opacity">
            LoL Season Timer
          </Link>
          <div className="flex gap-8">
            <Link href="/" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              Home
            </Link>
            <Link href="/about" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              About
            </Link>
            <Link href="/contact" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="text-sm font-semibold text-[#F0E6D2]">
              Privacy
            </Link>
            <Link href="/embed/config" className="text-sm font-semibold text-[#A09B8C] hover:text-[#F0E6D2] transition-colors">
              Embed
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-[1200px] mx-auto px-8 py-16">
        <h1 className="text-5xl font-bold text-[#F0E6D2] mb-3 tracking-tight">Privacy Policy</h1>
        <p className="text-[#5B5A56] text-sm mb-12">Last updated: November 18, 2025</p>

        <div className="space-y-8">
          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Introduction</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              At LoL Season Timer, we respect your privacy. This policy explains how we collect and use information when you visit our website.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Information We Collect</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              We automatically collect certain information when you visit:
            </p>
            <ul className="space-y-2 mb-4">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Browser type and version</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Device type and operating system</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Pages visited and time spent</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">IP address (anonymized)</li>
            </ul>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              We do not require accounts or collect personal information to use LoL Season Timer.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">How We Use Information</h2>
            <ul className="space-y-2">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Provide and maintain our service</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Improve user experience</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Analyze usage patterns</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Detect and prevent technical issues</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Cookies</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-4">
              We use cookies for:
            </p>
            <div className="space-y-4">
              <div>
                <strong className="text-[#F0E6D2] font-semibold">Essential Cookies:</strong>
                <span className="text-[#A09B8C] text-[0.9375rem]"> Required for basic functionality</span>
              </div>
              <div>
                <strong className="text-[#F0E6D2] font-semibold">Analytics:</strong>
                <span className="text-[#A09B8C] text-[0.9375rem]"> We use Vercel Analytics for anonymous usage data</span>
              </div>
              <div>
                <strong className="text-[#F0E6D2] font-semibold">Advertising:</strong>
                <span className="text-[#A09B8C] text-[0.9375rem]"> Google AdSense may use cookies for ads. You can opt out at </span>
                <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="text-[#0BC6E3] hover:underline">
                  Google&apos;s Ads Settings
                </a>
              </div>
            </div>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Third-Party Services</h2>
            <div className="space-y-4">
              <div>
                <p className="font-semibold text-[#F0E6D2] mb-1">Vercel (Hosting & Analytics)</p>
                <p className="text-[#A09B8C] text-[0.9375rem]">Our website is hosted on Vercel. Learn more: <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-[#0BC6E3] hover:underline">Vercel Privacy Policy</a></p>
              </div>
              <div>
                <p className="font-semibold text-[#F0E6D2] mb-1">Google AdSense</p>
                <p className="text-[#A09B8C] text-[0.9375rem]">We display ads via Google AdSense. Learn more: <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-[#0BC6E3] hover:underline">Google Privacy Policy</a></p>
              </div>
            </div>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Your Rights</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem] mb-3">
              You have the right to:
            </p>
            <ul className="space-y-2">
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Access your data</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Request data deletion</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Opt out of cookies (except essential ones)</li>
              <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Object to data processing</li>
            </ul>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Children&#39;s Privacy</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              LoL Season Timer is not intended for children under 13. We do not knowingly collect information from children under 13.
            </p>
          </section>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">Contact</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              Questions about this policy? <Link href="/contact" className="text-[#0BC6E3] hover:underline">Contact us</Link>.
            </p>
          </section>
        </div>
      </main>

      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
