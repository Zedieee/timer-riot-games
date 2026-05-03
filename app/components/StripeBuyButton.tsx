'use client';

import Script from 'next/script';

type StripeBuyButtonProps = {
  variant?: 'nav' | 'footer';
};

export default function StripeBuyButton({ variant = 'footer' }: StripeBuyButtonProps) {
  const buyButtonId = process.env.NEXT_PUBLIC_STRIPE_BUY_BUTTON_ID;
  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;

  if (!buyButtonId || !publishableKey) return null;

  const wrapperClassName =
    variant === 'nav'
      ? [
          'inline-flex items-center justify-center',
          'rounded-lg border border-[rgba(200,170,110,0.12)]',
          'bg-black/30 backdrop-blur-md',
          'px-2 py-1',
        ].join(' ')
      : [
          'inline-flex items-center justify-center',
          'rounded-xl border border-[rgba(200,170,110,0.12)]',
          'bg-black/20 backdrop-blur-md',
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
      <stripe-buy-button buy-button-id={buyButtonId} publishable-key={publishableKey}></stripe-buy-button>
    </div>
  );
}
