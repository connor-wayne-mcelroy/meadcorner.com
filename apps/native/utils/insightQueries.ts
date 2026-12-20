import type { QueryClient } from '@tanstack/react-query';

export const insightKeys = {
  overview: ['insights-overview'],
  fermentation: ['fermentation-trends'],
  ingredients: ['ingredient-usage'],
  tasting: ['tasting-feedback'],
  photos: ['photo-activity'],
} as const;

type Section = keyof typeof insightKeys;

export function refreshInsights(client: QueryClient, ...sections: Section[]) {
  const keys = sections.length ? sections.map((s) => insightKeys[s]) : Object.values(insightKeys);
  return Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey, exact: true })));
}

export function refreshRecipe(client: QueryClient, batchId: number) {
  void client.invalidateQueries({ queryKey: ['batchIngredients', batchId] });
  void client.invalidateQueries({ queryKey: ['public-batch', batchId] });
  void refreshInsights(client, 'ingredients');
}
