import { ImageResponse } from 'next/og'

export const runtime = 'edge'

export const size = {
  width: 32,
  height: 32,
}

export const contentType = 'image/png'

export default function Icon() {
  const gradientColors = 'linear-gradient(135deg, #3b82f6 0%, #a855f7 50%, #ec4899 100%)';
  const circleColor = '#1e1b4b'; // Un azul oscuro/morado para el interior

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          // Establecer el fondo del 'canvas' como transparente para el efecto sin fondo
        }}
      >
        <div
          style={{
            // Contenedor principal que actúa como el borde del gradiente
            width: '100%',
            height: '100%',
            borderRadius: '50%',
            background: gradientColors,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2px', // Simula el grosor del borde
          }}
        >
          <div
            style={{
              // Círculo interior con el contenido
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: circleColor,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              lineHeight: 1, // Ajusta el espaciado entre líneas
              paddingTop: '1px', // Pequeño ajuste visual
            }}
          >
            <span
              style={{
                fontSize: '10px', // Tamaño de fuente para "LoL"
                fontWeight: 'bold',
                marginBottom: '-1px', // Ajuste para acercar "TIMER"
              }}
            >
              LoL
            </span>
            <span
              style={{
                fontSize: '4px', // Tamaño de fuente para "TIMER"
                fontWeight: 'normal',
                opacity: 0.8, // Ligeramente más tenue
              }}
            >
              TIMER
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  )
}