'use client';

import { useEffect, useRef, useState } from 'react';

interface AdSenseProps {
  adSlot: string;
  adFormat?: string;
  adLayout?: string;
  fullWidthResponsive?: boolean;
  style?: React.CSSProperties;
}

export default function AdSense({ 
  adSlot, 
  adFormat = 'auto',
  adLayout,
  fullWidthResponsive = true,
  style = { display: 'block' }
}: AdSenseProps) {
  const [showFallback, setShowFallback] = useState(false);
  const adRef = useRef<HTMLModElement | null>(null);

  const adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!adClient) {
      setShowFallback(true);
      return;
    }

    // Evitar ejecutar AdSense si el contenedor no está visible o no tiene ancho.
    // Solo comprobamos el ancho: las unidades responsive/fluid (p.ej. in-article)
    // empiezan con altura 0 hasta que se rellena el anuncio.
    const node = adRef.current as unknown as HTMLElement | null;
    if (!node || node.offsetWidth === 0) {
      return;
    }

    try {
      // @ts-expect-error - AdSense global object
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
      setShowFallback(true);
      return;
    }
 
    // Si después de un tiempo razonable el slot sigue vacío (sin contenido), asumimos bloqueo o falta de fill y mostramos fallback
    const timeoutId = window.setTimeout(() => {
      const currentNode = adRef.current as unknown as HTMLElement | null;
      if (!currentNode) return;

      const hasContent = currentNode.innerHTML.trim().length > 0;

      // Para unidades con altura fija (p.ej. 160x600), la altura puede ser > 0 incluso si no hay anuncio.
      // En ese caso nos guiamos por la ausencia de contenido dentro del <ins>.
      if (!hasContent) {
        setShowFallback(true);
      }
    }, 4000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [adClient]);

  if (showFallback) {
    return (
      <div className="flex justify-center items-center" style={style}>
        <img
          src="/adblock-reminder.png"
          alt="Please consider disabling ad blocker to support the site"
          className="max-w-full h-auto"
        />
      </div>
    );
  }

  return (
    <ins
      className="adsbygoogle"
      ref={adRef as React.RefObject<any>}
      style={style}
      data-ad-client={adClient}
      data-ad-slot={adSlot}
      data-ad-format={adFormat}
      {...(adLayout ? { 'data-ad-layout': adLayout } : {})}
      data-full-width-responsive={fullWidthResponsive.toString()}
    />
  );
}
