import Link from 'next/link';
import Navigation from '../components/Navigation';
import SideRailAds from '../components/SideRailAds';
import SupportButton from '../components/SupportButton';
import { pageMetadata } from '@/lib/seo/site';

export const metadata = pageMetadata({
  title: 'Contact - LoL Season Timer',
  description: 'Get in touch with the LoL Season Timer team.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <Navigation />
      <SideRailAds />

      <main className="max-w-[1200px] mx-auto px-8 py-16">
        <h1 className="text-4xl font-bold text-white mb-8">Contact Us</h1>

        <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-8">
          <p className="text-gray-300 leading-relaxed mb-6">
            We&#39;d love to hear from you! Whether you have questions, suggestions, or found a bug, feel free to reach out.
          </p>

          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white mb-2">Email</h2>
              <p className="text-gray-300">
                For general inquiries, feedback, or support:
              </p>
              <a href="mailto:contact@endofseasontracker.com" className="text-blue-400 hover:underline">
                
              contact@endofseasontracker.com
              </a>
            </div>

            <div>
              <h2 className="text-xl font-bold text-white mb-2">Bug Reports</h2>
              <p className="text-gray-300">
                Found an issue? Let us know with as much detail as possible including:
              </p>
              <ul className="text-gray-300 ml-6 mt-2 space-y-1">
                <li>• What you were trying to do</li>
                <li>• What happened instead</li>
                <li>• Your browser and device type</li>
              </ul>
            </div>

            <div>
              <h2 className="text-xl font-bold text-white mb-2">Feature Requests</h2>
              <p className="text-gray-300">
                Have an idea to improve LoL Season Timer? We&#39;re always looking for ways to make the tool more useful for the League of Legends community.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-700/50">
            <p className="text-gray-400 text-sm">
              We typically respond within 24-48 hours. Please note that we&#39;re a small team and may take longer during busy periods.
            </p>
          </div>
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
