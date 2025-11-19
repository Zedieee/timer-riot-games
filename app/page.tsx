import CountdownTimer from './components/CountdownTimer';
import AdSense from './components/AdSense';
import JsonLd from './components/JsonLd';
import { getSeasonData } from './api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function Home() {
  const { startDate, endDate, seasonName } = await getSeasonData();

  return (
    <div className="relative min-h-screen overflow-y-auto bg-linear-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col">
      <JsonLd />
      {/* Patrón de fondo animado */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.3),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.3),transparent_50%)]" />
      </div>
      <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent" />
      
      {/* Banner izquierdo - Desktop only */}
      <aside className="hidden xl:block fixed left-4 top-1/2 -translate-y-1/2 z-20 w-40">
        <div className="bg-slate-800/30 backdrop-blur-sm rounded-lg p-2 border border-slate-700/50">
          <AdSense 
            adSlot="1234567890"
            adFormat="vertical"
            style={{ display: 'block', minHeight: '600px' }}
          />
        </div>
      </aside>

      {/* Banner derecho - Desktop only */}
      <aside className="hidden xl:block fixed right-4 top-1/2 -translate-y-1/2 z-20 w-40">
        <div className="bg-slate-800/30 backdrop-blur-sm rounded-lg p-2 border border-slate-700/50">
          <AdSense 
            adSlot="0987654321"
            adFormat="vertical"
            style={{ display: 'block', minHeight: '600px' }}
          />
        </div>
      </aside>
      
      {/* Navegación superior */}
      <nav className="relative z-10 flex justify-between items-center px-8 py-4" role="navigation" aria-label="Main navigation">
        <h1 className="text-2xl font-bold text-white tracking-wider">LoL Season Timer</h1>
        <div className="flex gap-6 text-sm text-gray-300">
          <a href="/about" className="hover:text-white transition-colors">
            About
          </a>
          <a href="/contact" className="hover:text-white transition-colors">
            Contact
          </a>
          <a href="/privacy" className="hover:text-white transition-colors">
            Privacy
          </a>
          <a href="/embed/config" className="hover:text-white transition-colors" aria-label="Embed Configuration">
            Embed
          </a>
        </div>
      </nav>

      {/* Contenido principal */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 md:px-8 py-8" role="main">
        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} />
        
        {/* Content Sections - VISIBLE */}
        <div className="max-w-4xl mx-auto mt-12 space-y-8 text-sm">
          <section className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/30 rounded-lg p-6">
            <h2 className="text-xl font-bold text-white mb-3">What is LoL Season Timer?</h2>
            <p className="text-gray-300 leading-relaxed text-sm">
              LoL Season Timer is a tool created to help League of Legends players know exactly how much time is left in the current season. The duration of each season changes every year and the official date often goes unnoticed. This counter updates the remaining time in real-time and shows the total progress of the season from its start to its completion.
            </p>
          </section>

          <div className="grid md:grid-cols-2 gap-6">
            <section className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/30 rounded-lg p-6">
              <h3 className="text-lg font-bold text-white mb-3">Season 2025 Dates</h3>
              <p className="text-gray-300 text-sm mb-2">
                League of Legends seasons start and end on specific dates defined by Riot Games. For 2025, the season started on January 8, 2025 and ends on December 9, 2025.
              </p>
              <p className="text-gray-300 text-sm">
                These dates were confirmed by official announcements and may vary slightly by region.
              </p>
            </section>

            <section className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/30 rounded-lg p-6">
              <h3 className="text-lg font-bold text-white mb-3">Why Season End Matters?</h3>
              <ul className="space-y-2 text-gray-300 text-sm">
                <li>• Deadline to climb ranks</li>
                <li>• Distribution of ranked rewards</li>
                <li>• Rank resets</li>
                <li>• Major patch changes</li>
              </ul>
            </section>
          </div>

          <section className="bg-slate-800/20 backdrop-blur-sm border border-slate-700/30 rounded-lg p-6">
            <h3 className="text-lg font-bold text-white mb-4">Frequently Asked Questions</h3>
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-semibold text-white mb-1">Does the timer update automatically?</p>
                <p className="text-gray-300">Yes, the timer updates every second to show the exact time remaining until the end of the season.</p>
              </div>
              <div>
                <p className="font-semibold text-white mb-1">Do the dates apply to all regions?</p>
                <p className="text-gray-300">The dates are generally the same for all major regions, although there may be small hour variations depending on the time zone.</p>
              </div>
              <div>
                <p className="font-semibold text-white mb-1">Is this page affiliated with Riot Games?</p>
                <p className="text-gray-300">No, LoL Season Timer is an independent site created by fans. We are not affiliated with Riot Games, Inc.</p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-4 text-gray-400 text-xs" role="contentinfo">
        <p>Live countdown timer for League of Legends Season 2025 end date. Track ranked season progress in real-time.</p>
        <p className="mt-1">© {new Date().getFullYear()} LoL Season Timer. Real-time LoL season tracking.</p>
      </footer>
    </div>
  );
}
