import Link from 'next/link';

export const metadata = {
  title: "Privacy Policy - LoL Season Timer",
  description: "Privacy policy for LoL Season Timer. Learn how we protect your data.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      <nav className="border-b border-slate-700/50 px-8 py-4 flex justify-between items-center">
        <Link href="/" className="text-2xl font-bold text-white hover:text-blue-400 transition-colors">
          LoL Season Timer
        </Link>
        <div className="flex gap-6 text-sm text-gray-300">
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <Link href="/about" className="hover:text-white transition-colors">
            About
          </Link>
          <Link href="/contact" className="hover:text-white transition-colors">
            Contact
          </Link>
          <Link href="/privacy" className="text-white">
            Privacy
          </Link>
          <Link href="/embed/config" className="hover:text-white transition-colors">
            Embed
          </Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold text-white mb-2">Privacy Policy</h1>
        <p className="text-gray-400 mb-8">Last updated: November 18, 2025</p>

        <div className="space-y-6">
          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Introduction</h2>
            <p className="text-gray-300 leading-relaxed">
              At LoL Season Timer, we respect your privacy. This policy explains how we collect and use information when you visit our website.
            </p>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Information We Collect</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              We automatically collect certain information when you visit:
            </p>
            <ul className="space-y-1 text-gray-300 ml-6">
              <li>• Browser type and version</li>
              <li>• Device type and operating system</li>
              <li>• Pages visited and time spent</li>
              <li>• IP address (anonymized)</li>
            </ul>
            <p className="text-gray-300 leading-relaxed mt-3">
              We do not require accounts or collect personal information to use LoL Season Timer.
            </p>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">How We Use Information</h2>
            <ul className="space-y-1 text-gray-300 ml-6">
              <li>• Provide and maintain our service</li>
              <li>• Improve user experience</li>
              <li>• Analyze usage patterns</li>
              <li>• Detect and prevent technical issues</li>
            </ul>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Cookies</h2>
            <p className="text-gray-300 leading-relaxed mb-3">
              We use cookies for:
            </p>
            <ul className="space-y-2 text-gray-300">
              <li>
                <strong className="text-white">Essential Cookies:</strong> Required for basic functionality
              </li>
              <li>
                <strong className="text-white">Analytics:</strong> We use Vercel Analytics for anonymous usage data
              </li>
              <li>
                <strong className="text-white">Advertising:</strong> Google AdSense may use cookies for ads. You can opt out at{' '}
                <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                  Google&#39;s Ad Settings
                </a>
              </li>
            </ul>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Third-Party Services</h2>
            <div className="space-y-3 text-gray-300">
              <div>
                <p className="font-semibold text-white">Vercel (Hosting & Analytics)</p>
                <p>Our website is hosted on Vercel. Learn more: <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Vercel Privacy Policy</a></p>
              </div>
              <div>
                <p className="font-semibold text-white">Google AdSense</p>
                <p>We display ads via Google AdSense. Learn more: <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Google Privacy Policy</a></p>
              </div>
            </div>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Your Rights</h2>
            <p className="text-gray-300 leading-relaxed mb-2">
              You have the right to:
            </p>
            <ul className="space-y-1 text-gray-300 ml-6">
              <li>• Access your data</li>
              <li>• Request data deletion</li>
              <li>• Opt out of cookies (except essential ones)</li>
              <li>• Object to data processing</li>
            </ul>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Children&#39;s Privacy</h2>
            <p className="text-gray-300 leading-relaxed">
              LoL Season Timer is not intended for children under 13. We do not knowingly collect information from children under 13.
            </p>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Contact</h2>
            <p className="text-gray-300 leading-relaxed">
              Questions about this policy? <Link href="/contact" className="text-blue-400 hover:underline">Contact us</Link>.
            </p>
          </section>
        </div>
      </main>

      <footer className="text-center py-8 text-gray-400 text-sm border-t border-slate-700/50 mt-16">
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
