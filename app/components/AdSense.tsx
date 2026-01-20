'use client';

import { useEffect, useRef } from 'react';

interface AdSenseProps {
  adSlot: string;
  adFormat?: string;
  fullWidthResponsive?: boolean;
  style?: React.CSSProperties;
}

export default function AdSense({ 
  adSlot, 
  adFormat = 'auto',
  fullWidthResponsive = true,
  style = { display: 'block' }
}: AdSenseProps) {
  const adRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    // Evitar ejecutar AdSense si el contenedor no está visible o no tiene ancho
    const node = adRef.current as unknown as HTMLElement | null;
    if (!node || node.offsetWidth === 0 || node.offsetHeight === 0) {
      return;
    }

    try {
      // @ts-expect-error - AdSense global object
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (err) {
      console.error('AdSense error:', err);
    }
  }, []);

  const adClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  if (!adClient) {
    return null; // No mostrar ads en desarrollo si no hay client ID
  }

  return (
    <ins
      className="adsbygoogle"
      ref={adRef as React.RefObject<any>}
      style={style}
      data-ad-client={adClient}
      data-ad-slot={adSlot}
      data-ad-format={adFormat}
      data-full-width-responsive={fullWidthResponsive.toString()}
    />
  );
}
