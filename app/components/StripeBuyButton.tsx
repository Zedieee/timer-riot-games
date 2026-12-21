'use client';

import Script from 'next/script';
import { useMemo, useState } from 'react';

type StripeBuyButtonProps = {
  variant?: 'nav' | 'footer';
  buyButtonId?: string;
};

const FALLBACK_BUY_BUTTON_ID_US = 'buy_btn_1TSsXJBMH2v3N3d2uDJfe6NB';
const FALLBACK_BUY_BUTTON_ID_MX = 'buy_btn_1TSryJBMH2v3N3d2zWWbwK4F';

export default function StripeBuyButton({ variant = 'footer', buyButtonId }: StripeBuyButtonProps) {
  const legacyBuyButtonId = process.env.NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID;
  const buyButtonIdUs = process.env.NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID_US ?? legacyBuyButtonId ?? FALLBACK_BUY_BUTTON_ID_US;
  const buyButtonIdMx = process.env.NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID_MX ?? FALLBACK_BUY_BUTTON_ID_MX;
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  const [selectedCountry, setSelectedCountry] = useState<'us' | 'mx' | null>(buyButtonId ? 'us' : null);

  const resolvedBuyButtonId = useMemo(() => {
    if (buyButtonId) return buyButtonId;
    if (selectedCountry === 'us') return buyButtonIdUs;
    if (selectedCountry === 'mx') return buyButtonIdMx;
    return null;
  }, [buyButtonId, buyButtonIdMx, buyButtonIdUs, selectedCountry]);

  if (!publishableKey) return null;

  const wrapperClassName =
    variant === 'nav'
      ? [
          'inline-flex items-center justify-center',
          'w-full',
          'rounded-lg border border-site-contrast/10',
          'bg-site-recessed/30 backdrop-blur-md',
          'px-2 py-1',
        ].join(' ')
      : [
          'inline-flex items-center justify-center',
          'rounded-xl border border-site-contrast/10',
          'bg-site-recessed/20 backdrop-blur-md',
          'px-3 py-2',
        ].join(' ');

  return (
    <div className={wrapperClassName}>
      {/* Embed oficial de Stripe Buy Button */}
      <Script
        id="stripe-buy-button-js"
        async
        src="https://js.stripe.com/v3/buy-button.js"
        strategy="afterInteractive"
      />

      {!resolvedBuyButtonId ? (
        <ul className="flex w-full flex-col gap-2">
          <li className="w-full">
            <button
              type="button"
              aria-label="Mexico"
              className="flex w-full items-center justify-center gap-2 rounded-md border border-site-contrast/10 bg-site-recessed/20 px-2 py-2 text-sm hover:bg-site-recessed/30"
              onClick={() => setSelectedCountry('mx')}
            >
              <span aria-hidden="true">🇲🇽</span>
              <span>Mexico</span>
            </button>
          </li>
          <li className="w-full">
            <button
              type="button"
              aria-label="United States"
              className="flex w-full items-center justify-center gap-2 rounded-md border border-site-contrast/10 bg-site-recessed/20 px-2 py-2 text-sm hover:bg-site-recessed/30"
              onClick={() => setSelectedCountry('us')}
            >
              <span aria-hidden="true">🇺🇸</span>
              <span>United States</span>
            </button>
          </li>
        </ul>
      ) : (
        <div key={resolvedBuyButtonId} className="w-full">
          <stripe-buy-button buy-button-id={resolvedBuyButtonId} publishable-key={publishableKey}></stripe-buy-button>
        </div>
      )}
    </div>
  );
}
