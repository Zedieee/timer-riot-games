'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

interface AdSenseProps {
  adSlot: string;
  adFormat?: string;
  adLayout?: string;
  fullWidthResponsive?: boolean;
  compactFallback?: boolean;
  style?: React.CSSProperties;
}

export default function AdSense({ 
  adSlot, 
  adFormat = 'auto',
  adLayout,
  fullWidthResponsive = true,
  compactFallback = false,
  style = { display: 'block' }
}: AdSenseProps) {
  const [showFallback, setShowFallback] = useState(false);
  const adRef = useRef<HTMLModElement | null>(null);

  const adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!adClient) return;

    // Evitar ejecutar AdSense si el contenedor no está visible o no tiene ancho.
    // Solo comprobamos el ancho: las unidades responsive/fluid (p.ej. in-article)
    // empiezan con altura 0 hasta que se rellena el anuncio.
    const node = adRef.current;
    if (!node || node.offsetWidth === 0) {
      return;
    }

    try {
      // @ts-expect-error - AdSense global object
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
      const fallbackTimer = window.setTimeout(() => setShowFallback(true), 0);
      return () => window.clearTimeout(fallbackTimer);
    }
 
    // Si después de un tiempo razonable el slot sigue vacío (sin contenido), asumimos bloqueo o falta de fill y mostramos fallback
    const timeoutId = window.setTimeout(() => {
      const currentNode = adRef.current;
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

  if (!adClient || showFallback) {
    return (
      <div className="flex justify-center items-center" style={style}>
        <Image
          src="/adblock-reminder.png"
          width={1024}
          height={1536}
          sizes={compactFallback ? '(min-width: 640px) 144px, 112px' : '(min-width: 1280px) 320px, 100vw'}
          alt="Please consider disabling ad blocker to support the site"
          className={compactFallback ? 'mx-auto h-auto w-[112px] max-w-full sm:w-[144px]' : 'max-w-full h-auto'}
        />
      </div>
    );
  }

  return (
    <ins
      className="adsbygoogle"
      ref={adRef}
      style={style}
      data-ad-client={adClient}
      data-ad-slot={adSlot}
      data-ad-format={adFormat}
      {...(adLayout ? { 'data-ad-layout': adLayout } : {})}
      data-full-width-responsive={fullWidthResponsive.toString()}
    />
  );
}
