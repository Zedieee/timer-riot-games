export {};

type StripeBuyButtonElementProps = {
  'buy-button-id': string;
  'publishable-key': string;
};

declare module 'react/jsx-runtime' {
  namespace JSX {
    interface IntrinsicElements {
      'stripe-buy-button': StripeBuyButtonElementProps;
    }
  }
}

declare module 'react/jsx-dev-runtime' {
  namespace JSX {
    interface IntrinsicElements {
      'stripe-buy-button': StripeBuyButtonElementProps;
    }
  }
}
