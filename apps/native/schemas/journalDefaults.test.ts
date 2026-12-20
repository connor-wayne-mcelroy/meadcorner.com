import { bottlingDefaults } from './bottlings';
import { readingDefaults } from './readings';
import { temperatureReadingDefaults } from './temperatureReadings';
import { stepFeedDefaults } from './stepFeeds';
import { tastingNoteDefaults } from './tastingNotes';
import { noteDefaults } from './notes';
import { phReadingDefaults } from './phReadings';
afterEach(() => {
  jest.useRealTimers();
});
it.each([
  bottlingDefaults,
  readingDefaults,
  temperatureReadingDefaults,
  stepFeedDefaults,
  tastingNoteDefaults,
  noteDefaults,
  phReadingDefaults,
])('uses the time the form opens for %p', (defaults) => {
  jest.useFakeTimers().setSystemTime(new Date('2026-12-18T23:59:00Z'));
  const first = defaults();
  jest.advanceTimersByTime(120000);
  expect(defaults().date).toBe('2026-12-19T00:01:00.000Z');
  expect(first.date).toBe('2026-12-18T23:59:00.000Z');
});
