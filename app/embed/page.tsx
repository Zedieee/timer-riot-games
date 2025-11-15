import CountdownTimer from '../components/CountdownTimer';
import { getSeasonData } from '../api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function EmbedPage({
  searchParams,
}: {
  searchParams: { transparent?: string };
}) {
  const { startDate, endDate, seasonName } = await getSeasonData();
  const transparent = searchParams.transparent === 'true';

  return (
    <div 
      className={`relative h-screen overflow-hidden flex flex-col items-center justify-center ${
        transparent ? 'bg-transparent' : 'bg-linear-to-br from-slate-900 via-blue-950 to-slate-900'
      }`}
    >
      {!transparent && (
        <>
          {/* Patrón de fondo animado */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.3),transparent_50%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(168,85,247,0.3),transparent_50%)]" />
          </div>
          <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-transparent to-transparent" />
        </>
      )}
      
      {/* Contenido principal */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 md:px-8" role="main">
        <CountdownTimer startDate={startDate} endDate={endDate} seasonName={seasonName} />
      </main>
    </div>
  );
}
