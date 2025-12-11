import CountdownTimer from './components/CountdownTimer';
import Navigation from './components/Navigation';
import JsonLd from './components/JsonLd';
import NewsletterSignup from './components/NewsletterSignup';
import { getSeasonData } from './api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function Home() {
  const { startDate, endDate, seasonName } = await getSeasonData();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#000000] to-[#0A0E12] flex flex-col">
      <JsonLd />
      <Navigation />

      {/* Contenido principal */}
      <main className="max-w-[1200px] mx-auto px-8 py-16 flex-1" role="main">
        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} />
        
        {/* Content Sections - VISIBLE */}
        <div className="mt-16 space-y-8">
          {/* Newsletter Signup */}
          <NewsletterSignup />

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-5 tracking-tight">What is LoL Season Timer?</h2>
            <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
              Track exactly how much time remains in the current League of Legends ranked season. Season durations change each year, and official end dates often go unnoticed. This tool provides real-time countdown and shows total season progress.
            </p>
          </section>

          <div className="grid md:grid-cols-2 gap-8">
            <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
              <h3 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Season 2025 Dates</h3>
              <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">
                Season 2025 runs from January 8, 2025 to January 8, 2026. Dates are confirmed by Riot Games and may vary slightly by region.
              </p>
            </section>

            <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
              <h3 className="text-xl font-bold text-[#F0E6D2] mb-4 tracking-tight">Why It Matters</h3>
              <ul className="space-y-3">
                <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Final deadline to climb ranks</li>
                <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Ranked rewards distribution</li>
                <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Rank resets for new season</li>
                <li className="text-[#A09B8C] text-[0.9375rem] pl-6 relative before:content-[''] before:absolute before:left-0 before:top-[0.6em] before:w-1 before:h-1 before:bg-[#C8AA6E] before:rounded-full">Major gameplay updates</li>
              </ul>
            </section>
          </div>

          <section className="bg-[#111318] border border-[rgba(200,170,110,0.12)] rounded-xl p-10">
            <h2 className="text-3xl font-bold text-[#F0E6D2] mb-6 tracking-tight">FAQ</h2>
            <div className="space-y-6">
              <div className="pb-6 border-b border-[rgba(200,170,110,0.12)]">
                <h4 className="text-base font-semibold text-[#F0E6D2] mb-3">Does the timer update automatically?</h4>
                <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">Yes, the timer updates every second to show exact time remaining.</p>
              </div>
              <div className="pb-6 border-b border-[rgba(200,170,110,0.12)]">
                <h4 className="text-base font-semibold text-[#F0E6D2] mb-3">Do dates apply to all regions?</h4>
                <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">Dates are generally the same for all major regions, with small timezone variations.</p>
              </div>
              <div>
                <h4 className="text-base font-semibold text-[#F0E6D2] mb-3">Is this affiliated with Riot Games?</h4>
                <p className="text-[#A09B8C] leading-relaxed text-[0.9375rem]">No, this is an independent fan-created tool. Not affiliated with Riot Games, Inc.</p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-[#5B5A56] text-xs border-t border-[rgba(200,170,110,0.12)] mt-16" role="contentinfo">
        <div className="mb-4">
          <a 
            href="https://ko-fi.com/endofseasontracker" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#13C3FF] hover:bg-[#0FB5EE] text-white font-semibold rounded-lg transition-colors duration-200 text-sm"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.881 8.948c-.773-4.085-4.859-4.593-4.859-4.593H.723c-.604 0-.679.798-.679.798s-.082 7.324-.022 11.822c.164 2.424 2.586 2.672 2.586 2.672s8.267-.023 11.966-.049c2.438-.426 2.683-2.566 2.658-3.734 4.352.24 7.422-2.831 6.649-6.916zm-11.062 3.511c-1.246 1.453-4.011 3.976-4.011 3.976s-.121.119-.31.023c-.076-.057-.108-.09-.108-.09-.443-.441-3.368-3.049-4.034-3.954-.709-.965-1.041-2.7-.091-3.71.951-1.01 3.005-1.086 4.363.407 0 0 1.565-1.782 3.468-.963 1.904.82 1.832 3.011.723 4.311zm6.173.478c-.928.116-1.682.028-1.682.028V7.284h1.77s1.971.551 1.971 2.638c0 1.913-.985 2.667-2.059 3.015z"/>
            </svg>
            Support Us on Ko-fi
          </a>
        </div>
        <p>Live countdown timer for League of Legends Season 2025 end date. Track ranked season progress in real-time.</p>
        <p className="mt-1">© {new Date().getFullYear()} LoL Season Timer. Real-time LoL season tracking.</p>
      </footer>
    </div>
  );
}
