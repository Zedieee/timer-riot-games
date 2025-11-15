import CountdownTimer from './components/CountdownTimer';
import AdSense from './components/AdSense';
import JsonLd from './components/JsonLd';
import { getSeasonData } from './api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function Home() {
  const { startDate, endDate, seasonName } = await getSeasonData();

  return (
    <div className="relative h-screen overflow-hidden bg-linear-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col">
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
          <a href="/embed/config" className="hover:text-white transition-colors" aria-label="Embed Configuration">
            Embed
          </a>
          <a href="https://www.leagueoflegends.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="League of Legends Ranked">
            Ranked
          </a>
          <a href="https://twitter.com/leagueoflegends" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="League of Legends Twitter">
            Twitter
          </a>
          <a href="https://discord.gg/leagueoflegends" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" aria-label="League of Legends Discord">
            Discord
          </a>
        </div>
      </nav>

      {/* Contenido principal */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 md:px-8" role="main">
        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} />
        
        {/* SEO Content - Hidden visually but readable by search engines */}
        <div className="sr-only">
          <h2>When Does League of Legends Season 2025 End?</h2>
          <p>
            The League of Legends Season 2025 ranked season is currently active. 
            This live countdown timer shows exactly when the season ends so you can 
            plan your ranked climb and secure your end-of-season rewards.
          </p>
          <h3>Season End Rewards</h3>
          <p>
            Make sure to complete your ranked placement matches and maintain your 
            rank before the season ends to earn exclusive skins, borders, and icons.
          </p>
          <h3>Real-Time Season Tracker</h3>
          <p>
            Our timer automatically updates to show days, hours, minutes, and seconds 
            remaining in the current League of Legends season. Never miss the deadline!
          </p>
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
