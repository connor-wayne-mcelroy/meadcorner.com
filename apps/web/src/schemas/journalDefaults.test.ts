import { describe, it, expect, vi, afterEach } from 'vitest';
import { bottlingDefaults } from './bottlings';
import { readingDefaults } from './readings';
import { phReadingDefaults } from './phReadings';
import { temperatureReadingDefaults } from './temperatureReadings';
import { stepFeedDefaults } from './stepFeeds';
import { nutrientAdditionDefaults } from './nutrientAdditions';
import { noteDefaults } from './notes';
import { tastingNoteDefaults } from './tastingNotes';
describe('New journal entries', () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  it.each([
    bottlingDefaults,
    readingDefaults,
    phReadingDefaults,
    temperatureReadingDefaults,
    stepFeedDefaults,
    nutrientAdditionDefaults,
    noteDefaults,
    tastingNoteDefaults,
  ])('%s gets the time of each opening', (defaults) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T23:59:59Z'));
    const first = defaults();
    vi.advanceTimersByTime(3000);
    expect(first.date).toBe('2026-12-31T23:59:59.000Z');
    expect(defaults().date).toBe('2027-01-01T00:00:02.000Z');
  });
});
