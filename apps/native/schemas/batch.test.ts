import { batchCopyName } from './batch';
it('keeps duplicate names within the limit without splitting an emoji', () => {
  const prefix = 'x'.repeat(42);
  expect(batchCopyName(prefix + '🍯 honey')).toBe(prefix + ' (Copy)');
  expect(batchCopyName('a'.repeat(50))).toHaveLength(50);
});
