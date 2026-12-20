// The public calculators. One list feeds the tools index, the landing page
// grid, each calculator's page metadata and the sitemap test, so a new
// calculator only needs adding here (plus its route in App.tsx and a line in
// public/sitemap.xml, which a test checks).
export interface CalculatorInfo {
  path: string;
  /** Short name for cards and links. */
  name: string;
  /** One line for cards. */
  summary: string;
  /** <title> */
  metaTitle: string;
  /** <meta name="description">, ~150 characters. */
  metaDescription: string;
}

export const CALCULATORS: CalculatorInfo[] = [
  {
    path: '/tools/abv-calculator',
    name: 'ABV Calculator',
    summary: 'Alcohol by volume and sweetness level from your gravity readings.',
    metaTitle: 'Mead ABV Calculator | Batch Journal',
    metaDescription: 'Free mead ABV calculator: enter original and final gravity to get alcohol by volume and how sweet your mead finished.',
  },
  {
    path: '/tools/og-calculator',
    name: 'OG Estimator',
    summary: 'Estimate original gravity from honey weight and water volume.',
    metaTitle: 'Mead Original Gravity (OG) Estimator | Batch Journal',
    metaDescription: 'Estimate the original gravity of a mead from honey weight and water volume, in pounds and gallons or kilograms and liters.',
  },
  {
    path: '/tools/tosna30-calculator',
    name: 'TOSNA 3.0 Calculator',
    summary: 'A staggered Fermaid-O and Go-Ferm schedule for healthy yeast.',
    metaTitle: 'TOSNA 3.0 Calculator for Mead | Batch Journal',
    metaDescription: 'Free TOSNA 3.0 calculator: Go-Ferm and Fermaid-O amounts and a four-step staggered nutrient schedule from batch size and gravity.',
  },
  {
    path: '/tools/backsweetening-calculator',
    name: 'Backsweetening Calculator',
    summary: 'How much honey to add to reach the sweetness you want.',
    metaTitle: 'Mead Backsweetening Calculator | Batch Journal',
    metaDescription: 'Calculate how much honey to add to a finished mead to reach a target final gravity, by weight and volume.',
  },
  {
    path: '/tools/step-feed-calculator',
    name: 'Step Feed Planner',
    summary: 'Plan staggered honey additions to reach a higher final ABV.',
    metaTitle: 'Mead Step Feed Planner | Batch Journal',
    metaDescription: 'Plan step feeding for a high-ABV mead: how much honey to add at each step, and when, to reach your target without stressing the yeast.',
  },
  {
    path: '/tools/fortification-calculator',
    name: 'Fortification Calculator',
    summary: 'Spirit needed for a target ABV, or the ABV a given pour lands at.',
    metaTitle: 'Mead Fortification Calculator | Batch Journal',
    metaDescription: 'Calculate how much distilled spirit to add to a mead to reach a target ABV, or the ABV you will end at with the spirit you have.',
  },
  {
    path: '/tools/brix-calculator',
    name: 'Brix Converter',
    summary: 'Convert between Brix and specific gravity.',
    metaTitle: 'Brix to Specific Gravity Converter | Batch Journal',
    metaDescription: 'Convert Brix to specific gravity and back, for honey musts, juice and fruit additions.',
  },
  {
    path: '/tools/refractometer-correction-calculator',
    name: 'Refractometer Correction',
    summary: 'Correct refractometer readings once alcohol is present.',
    metaTitle: 'Refractometer Correction Calculator (Novotný) | Batch Journal',
    metaDescription: 'Correct refractometer readings taken during fermentation with the Novotný 2017 formula, and get gravity and ABV.',
  },
];

// React Router also matches "/tools/abv-calculator/", "/Tools/ABV-Calculator"
// and "/tools/%61bv-calculator", so decode and ignore trailing slashes and
// case. Callers use the returned `path` as the canonical URL.
export function findCalculator(path: string): CalculatorInfo | undefined {
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    // Malformed escapes: match on the raw path.
  }
  const normalized = (decoded.length > 1 ? decoded.replace(/\/+$/, '') : decoded).toLowerCase();
  return CALCULATORS.find((c) => c.path === normalized);
}
