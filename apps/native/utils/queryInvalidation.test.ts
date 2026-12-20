import { queryClient } from '@/api/client';
import { invalidateJournalEntryQueries, invalidateReadingQueries } from './queryInvalidation';
import { refreshInsights, refreshRecipe } from './insightQueries';
jest.mock('@/api/client', () => ({
  queryClient: new (jest.requireActual('@tanstack/react-query').QueryClient)(),
}));
const sections = [
  'insights-overview',
  'fermentation-trends',
  'photo-activity',
  'tasting-feedback',
  'ingredient-usage',
];
const keys = [
  ...sections.map((s) => [s]),
  ['batches'],
  ['community-batches'],
  ['batches', 8],
  ['me'],
  ...[
    'batchPhotos',
    'batches',
    'public-batch',
    'batchIngredients',
    'readings',
    'fermentationStats',
    'tastingNotes',
  ].map((k) => [k, 7]),
];
beforeEach(() => {
  for (const key of keys) queryClient.setQueryData(key, []);
});
afterEach(() => queryClient.clear());
function invalidated() {
  return keys.filter((key) => queryClient.getQueryState(key)?.isInvalidated);
}
it('refreshes all insights without touching unrelated data', async () => {
  await refreshInsights(queryClient);
  expect(invalidated()).toEqual(sections.map((s) => [s]));
});
it('refreshes photos and covers without refetching other batches', () => {
  invalidateJournalEntryQueries('batchPhotos', 7);
  expect(invalidated()).toEqual([
    ['photo-activity'],
    ['batches'],
    ['community-batches'],
    ['batchPhotos', 7],
    ['batches', 7],
    ['public-batch', 7],
  ]);
});
it('refreshes completion and fermentation data after gravity changes', () => {
  invalidateReadingQueries(7);
  expect(invalidated()).toEqual([
    ['insights-overview'],
    ['fermentation-trends'],
    ['batches'],
    ['batches', 7],
    ['public-batch', 7],
    ['readings', 7],
    ['fermentationStats', 7],
  ]);
});
it('refreshes ratings in both summaries', () => {
  invalidateJournalEntryQueries('tastingNotes', 7);
  expect(invalidated()).toEqual([
    ['insights-overview'],
    ['tasting-feedback'],
    ['public-batch', 7],
    ['tastingNotes', 7],
  ]);
});
it('refreshes usage after a recipe edit', () => {
  refreshRecipe(queryClient, 7);
  expect(invalidated()).toEqual([
    ['ingredient-usage'],
    ['public-batch', 7],
    ['batchIngredients', 7],
  ]);
});
