import Link from 'next/link';

export const metadata = {
  title: "About LoL Season Timer",
  description: "Learn about LoL Season Timer and how we help League of Legends players track season end dates.",
};

export default function AboutPage() {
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
          <Link href="/about" className="text-white">
            About
          </Link>
          <Link href="/contact" className="hover:text-white transition-colors">
            Contact
          </Link>
          <Link href="/privacy" className="hover:text-white transition-colors">
            Privacy
          </Link>
          <Link href="/embed/config" className="hover:text-white transition-colors">
            Embed
          </Link>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-12">
        <h1 className="text-4xl font-bold text-white mb-8">About LoL Season Timer</h1>

        <div className="space-y-6">
          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Our Mission</h2>
            <p className="text-gray-300 leading-relaxed">
              LoL Season Timer was created to help League of Legends players track exactly when the ranked season ends. We provide accurate, real-time countdown timers so players never miss important season deadlines.
            </p>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Who We Serve</h2>
            <ul className="space-y-2 text-gray-300">
              <li>• Ranked players who need to track season end dates</li>
              <li>• Content creators who want season countdown overlays</li>
              <li>• LoL communities keeping members informed</li>
              <li>• Casual players who don&#39;t want to miss rewards</li>
            </ul>
          </section>

          <section className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <h2 className="text-2xl font-bold text-white mb-3">Disclaimer</h2>
            <p className="text-gray-300 leading-relaxed">
              LoL Season Timer is an independent fan-made project. We are not affiliated with, endorsed by, or officially connected to Riot Games, Inc. League of Legends and all related content are trademarks of Riot Games, Inc.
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
