import CountdownTimer from './components/CountdownTimer';
import Navigation from './components/Navigation';
import JsonLd from './components/JsonLd';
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
                Season 2025 runs from January 8, 2025 to December 9, 2025. Dates are confirmed by Riot Games and may vary slightly by region.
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
        <p>Live countdown timer for League of Legends Season 2025 end date. Track ranked season progress in real-time.</p>
        <p className="mt-1">© {new Date().getFullYear()} LoL Season Timer. Real-time LoL season tracking.</p>
      </footer>
    </div>
  );
}
