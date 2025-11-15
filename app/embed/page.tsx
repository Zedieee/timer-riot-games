import SimpleTimer from '../components/SimpleTimer';
import { getSeasonData } from '../api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function EmbedPage(props: {
  searchParams: Promise<{ transparent?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { endDate } = await getSeasonData();
  // Soporta transparent=true, transparent=1, etc.
  const transparent = searchParams?.transparent === 'true' || searchParams?.transparent === '1';

  return (
    <div 
      className={`flex items-center justify-center min-h-screen ${
        transparent ? 'bg-transparent' : 'bg-slate-900'
      }`}
    >
      <SimpleTimer endDate={endDate} transparent={transparent} />
    </div>
  );
}
