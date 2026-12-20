import { litersToGallons } from './measurements';

export type BeginnerVolumeUnit = 'gallons' | 'liters';
export type BeginnerPreset = 'traditional' | 'cyser' | 'melomel' | 'metheglin';

type Portion = {
  key: string;
  label: string;
  gallons: [number, 'lb' | 'gal' | 'g'];
  liters: [number, 'g' | 'L'];
};

type Starter = {
  id: BeginnerPreset;
  title: string;
  blurb: string;
  portions: Portion[];
  mix: string;
  finish: string;
  journal: string;
};

function honey(label: string, pounds: number, grams: number): Portion {
  return { key: 'honey', label, gallons: [pounds, 'lb'], liters: [grams, 'g'] };
}

// Two kitchen-sized batches. A four-liter batch is slightly larger than a US gallon.
export const starters: Starter[] = [
  {
    id: 'traditional',
    title: 'Clover Field',
    blurb: 'Traditional · A simple way to taste what the honey brings.',
    portions: [honey('clover honey', 2.25, 1080)],
    mix: 'Taste a little honey first. Stir the rest into part of the water. Rinse the honey jar with a splash of water and add the rinse.',
    finish: 'Try a small sample on its own before deciding whether you want to change anything.',
    journal: 'What can you still smell from the jar of honey? Try a word like hay, pear or vanilla.',
  },
  {
    id: 'cyser',
    title: 'Orchard Picnic',
    blurb: 'Cyser · Tart apple juice with a gentle honey finish.',
    portions: [
      honey('wildflower honey', 1.75, 840),
      { key: 'applejuice', label: 'pasteurized apple juice without sorbate or benzoate', gallons: [0.5, 'gal'], liters: [2, 'L'] },
    ],
    mix: 'Pick a juice you like to drink. Stir the honey into some of the juice until it no longer coats the spoon, then pour in the rest of the juice.',
    finish: 'Taste a sample cool and again as it warms. Notice when the apple comes through most clearly.',
    journal: 'Save the juice brand or apple variety. Does the finished drink remind you of fresh apple or baked apple?',
  },
  {
    id: 'melomel',
    title: 'Blueberry Stain',
    blurb: 'Melomel · Blueberries lend color and a little tartness.',
    portions: [
      honey('clover honey', 2, 960),
      { key: 'blueberries', label: 'pasteurized unsweetened blueberry purée', gallons: [1, 'lb'], liters: [480, 'g'] },
    ],
    mix: 'Loosen the purée with a little water. Dissolve the honey in a separate splash of water and combine the two. Choose a vessel with extra space for the fruit foam.',
    finish: 'Let the pulp settle. Use a siphon to draw the clear portion off the fruit without stirring up the bottom.',
    journal: 'Take a photo against white paper at the start and another when clear. How much did the color change?',
  },
  {
    id: 'metheglin',
    title: 'Cinnamon Toast',
    blurb: 'Metheglin · A light cinnamon accent added at the end.',
    portions: [
      honey('wildflower honey', 2.25, 1080),
      { key: 'cinnamonstick', label: 'broken cinnamon stick, reserved for finishing', gallons: [2, 'g'], liters: [2, 'g'] },
    ],
    mix: 'Stir the honey into some water. Leave the cinnamon out for now so you can taste the plain mead first.',
    finish: 'Steep the cinnamon in a small cup of freshly boiled water. Strain and cool. Try a few drops in a measured sample. Use the proportion you like to season the batch, then check stability again.',
    journal: 'How much tea did you use per glass? Write it down before the next taste.',
  },
];

const units = {
  lb: ['pound', 'pounds'],
  g: ['grams', 'gram'],
  L: ['liters', 'liter'],
  gal: ['gallons', 'gallon'],
};

export function starterPlan(preset: BeginnerPreset, volumeUnit: BeginnerVolumeUnit) {
  const recipe = starters.find(entry => entry.id === preset);
  if (!recipe) throw new Error('Unknown starter recipe');
  const metric = volumeUnit === 'liters';
  const size = metric ? '4 L' : '1 US gal';
  const portions = recipe.portions.map(item => {
    const [amount, unit] = item[volumeUnit];
    return { key: item.key, amount, unit, label: item.label };
  });
  const recipeInstructions = [
    recipe.title + ' · ' + size + ' · Still mead',
    '',
    'What to gather',
    ...portions.map(item => '• ' + item.amount + ' ' + item.unit + ' ' + item.label),
    '• Drinking water to reach ' + size + ' total, including the ingredients above',
    '• Wine yeast and a complete mead nutrient, measured for this batch according to their labels',
    '',
    'Make the base',
    'Clean and sanitize your equipment. Mark the target volume on a fermenter with space above the mark for foam. ' + recipe.mix,
    '',
    'Fill to the mark with water and stir. Record the starting gravity with a hydrometer. Follow the yeast and nutrient packages for use and temperature. Fit an airlock so gas can escape.',
    '',
    'Finish and taste',
    'Track gravity over time. A quiet airlock alone cannot tell you when fermentation is complete. ' + recipe.finish,
    '',
    'This is a still recipe. Do not add sugar at bottling. Only bottle when fermentation is complete and gravity stays stable across readings several days apart. If you suspect a stall or are unsure, keep the batch under airlock.',
    '',
    'In your journal',
    recipe.journal,
  ].join('\n');
  return {
    name: recipe.title,
    description: recipe.blurb,
    gallons: metric ? litersToGallons(4) : 1,
    recipeInstructions,
    portions,
  };
}

type CatalogItem = { id: number; key: string | null };

// Keep the written list complete even on hosts with only a partial ingredient catalog.
export function starterRows(
  plan: ReturnType<typeof starterPlan>,
  ingredients: CatalogItem[],
  availableUnits: CatalogItem[],
) {
  return plan.portions.flatMap(({ key, unit, amount, label }) => {
    const ingredient = ingredients.find(item => item.key?.toLowerCase() === key);
    const measure = availableUnits.find(item => units[unit].includes(item.key?.toLowerCase() ?? ''));
    if (!ingredient || !measure) return [];
    return [{ ingredientId: ingredient.id, unitId: measure.id, amount, notes: label }];
  });
}
