declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
    'ga-disable-G-0000000000'?: boolean;
  }
}

export {};
