import CountdownTimer from './components/CountdownTimer';

async function getSeasonEndDate() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    const res = await fetch(`${baseUrl}/api/season-end`, {
      next: { revalidate: 300 } // Revalidar cada 5 minutos
    });
    
    if (!res.ok) {
      throw new Error('Failed to fetch season end date');
    }
    
    const data = await res.json();
    console.log('Fetched season data:', data);
    return data;
  } catch (error) {
    console.error('Error fetching season data:', error);
    throw error; // Lanzar error en lugar de fallback
  }
}

export default async function Home() {
  const { startDate, endDate, seasonName } = await getSeasonEndDate();

  return (
    <div className="relative min-h-screen overflow-hidden bg-linear-to-br from-slate-900 via-blue-950 to-slate-900">
      {/* Patrón de fondo animado */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.3),transparent_50%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.3),transparent_50%)]" />
      </div>
      <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent" />
      
      {/* Navegación superior */}
      <nav className="relative z-10 flex justify-between items-center px-8 py-6">
        <h1 className="text-2xl font-bold text-white tracking-wider">LoL Timer</h1>
        <div className="flex gap-6 text-sm text-gray-300">
          <a href="https://www.leagueoflegends.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
            Ranked
          </a>
          <a href="https://twitter.com/leagueoflegends" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
            Twitter
          </a>
          <a href="https://discord.gg/leagueoflegends" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
            Discord
          </a>
        </div>
      </nav>

      {/* Contenido principal */}
      <main className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-88px)] px-4 md:px-8">
        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} />
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center py-6 text-gray-400 text-sm">
        <p>Track when the current League of Legends season ends with our live countdown timer</p>
        <p className="mt-2">© {new Date().getFullYear()} LoL Timer. All rights reserved.</p>
      </footer>
    </div>
  );
}
