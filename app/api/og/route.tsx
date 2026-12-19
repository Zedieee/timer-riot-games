import { ImageResponse } from '@vercel/og';
import { NextRequest } from 'next/server';
import { limitPublicRequest } from '@/lib/public-rate-limit';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const limited = await limitPublicRequest(request, 'og');
    if (limited) return limited;
    const { searchParams } = new URL(request.url);
    
    const title = (searchParams.get('title') || 'League of Legends News').slice(0, 200);
    const category = searchParams.get('category') || 'riot';
    
    // Colores por categoría
    const categoryColors: Record<string, { primary: string; secondary: string }> = {
      riot: { primary: '#C8AA6E', secondary: '#785A28' },
      esports: { primary: '#0BC6E3', secondary: '#0A8EA8' },
      streamers: { primary: '#9146FF', secondary: '#6441A4' },
      patches: { primary: '#F0464F', secondary: '#BE1E2D' },
    };
    
    const colors = Object.hasOwn(categoryColors, category) ? categoryColors[category] : categoryColors.riot;
    
    // Emojis por categoría
    const categoryEmojis: Record<string, string> = {
      riot: '🎮',
      esports: '🏆',
      streamers: '📺',
      patches: '🔧',
    };
    
    const emoji = Object.hasOwn(categoryEmojis, category) ? categoryEmojis[category] : '📰';

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#0A0E12',
            backgroundImage: 'linear-gradient(135deg, #0A0E12 0%, #000000 100%)',
            padding: '60px 80px',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          {/* Logo y marca */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '40px',
            }}
          >
            <div
              style={{
                fontSize: 40,
                marginRight: 20,
              }}
            >
              ⏱️
            </div>
            <div
              style={{
                fontSize: 32,
                fontWeight: 700,
                color: '#F0E6D2',
                letterSpacing: '-0.02em',
              }}
            >
              LoL Timer
            </div>
          </div>

          {/* Categoría badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '30px',
            }}
          >
            <div
              style={{
                fontSize: 28,
                marginRight: 15,
              }}
            >
              {emoji}
            </div>
            <div
              style={{
                fontSize: 24,
                fontWeight: 600,
                color: colors.primary,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              {category}
            </div>
          </div>

          {/* Título principal */}
          <div
            style={{
              fontSize: 56,
              fontWeight: 800,
              color: '#F0E6D2',
              lineHeight: 1.2,
              marginBottom: 'auto',
              maxWidth: '100%',
              display: '-webkit-box',
              WebkitLineClamp: 3,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {title}
          </div>

          {/* Footer con acento de color */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              marginTop: 'auto',
              paddingTop: '40px',
              borderTop: `4px solid ${colors.primary}`,
            }}
          >
            <div
              style={{
                fontSize: 24,
                color: '#A09B8C',
              }}
            >
              endofseasontracker.com
            </div>
            <div
              style={{
                fontSize: 28,
                color: colors.primary,
                fontWeight: 700,
              }}
            >
              #LeagueOfLegends
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      },
    );
  } catch (error) {
    console.error('Error generating OG image:', error);
    return new Response('Failed to generate image', { status: 500 });
  }
}
