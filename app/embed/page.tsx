import SimpleTimer from '../components/SimpleTimer';
import { getSeasonData } from '../api/lib/getSeasonData';

export const revalidate = 300; // Revalidar cada 5 minutos

export default async function EmbedPage(props: {
  searchParams: Promise<{ transparent?: string }>;
}) {
  const searchParams = await props.searchParams;
  const { endDate } = await getSeasonData();
  // transparent=1 o transparent=true = transparente
  // transparent=0 o sin parámetro = con fondo
  const transparentParam = searchParams?.transparent;
  const transparent = transparentParam === '1' || transparentParam === 'true';

  return (
    <>
      <style>{`
        html, body {
          background: ${transparent ? 'transparent' : '#000000'} !important;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }
        ${transparent ? 'body { background: transparent !important; }' : ''}
      `}</style>
      <div 
        className="flex items-center justify-center min-h-screen"
        style={{ 
          background: transparent ? 'transparent' : 'linear-gradient(to bottom, #000000, #0A0E12)',
        }}
      >
        <SimpleTimer endDate={endDate} transparent={transparent} />
      </div>
    </>
  );
}
