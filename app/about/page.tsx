import Link from 'next/link';

export const metadata = {
  title: "About LoL Season Timer",
  description: "Learn about LoL Season Timer and how we help League of Legends players track season end dates.",
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12]">
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-black/40 border-b border-[rgba(200,170,110,0.12)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 py-4">
          <div className="flex justify-between items-center">
            <Link href="/" className="text-2xl font-bold text-[#C8AA6E] tracking-wider hover:text-[#F0E6D2] transition-colors">
              LoL Timer
            </Link>
            <div className="flex gap-8 text-sm">
              <Link href="/" className="text-[#A09B8C] hover:text-[#F0E6D2] transition-colors font-semibold">
                Home
              </Link>
              <Link href="/about" className="text-[#C8AA6E] hover:text-[#F0E6D2] transition-colors font-semibold">
                About
              </Link>
              <Link href="/contact" className="text-[#A09B8C] hover:text-[#F0E6D2] transition-colors font-semibold">
                Contact
              </Link>
              <Link href="/embed/config" className="text-[#A09B8C] hover:text-[#F0E6D2] transition-colors font-semibold">
                Embed
              </Link>
            </div>
          </div>
        </div>
      </nav>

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
        <p>© {new Date().getFullYear()} LoL Season Timer</p>
      </footer>
    </div>
  );
}
