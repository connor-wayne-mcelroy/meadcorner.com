import type { JournalItem } from '@/components/Journal/types';
import dayjs from 'dayjs';

/**
 * Combines multiple journal entry arrays into a single timeline array and sorts by date (newest first).
 * Each entry is tagged with its type for type discrimination.
 */
export function combineTimelineData(
  entries: { entries: Record<string, unknown>[]; type: JournalItem['type'] }[]
): JournalItem[] {
  const timelineData: JournalItem[] = entries.flatMap(
    ({ entries, type }) =>
      entries.map((entry) => ({
        ...(entry as Record<string, unknown>),
        type: type,
      })) as JournalItem[]
  );

  // Sort by date, newest first
  return timelineData.sort((a, b) => {
    const dateA = a.date;
    const dateB = b.date;
    const timestampA = dateA ? new Date(dateA).getTime() : 0;
    const timestampB = dateB ? new Date(dateB).getTime() : 0;
    return timestampB - timestampA;
  });
}

export interface TimelineGroup {
  date: string;
  entries: JournalItem[];
}

/**
 * Normalizes a date string to YYYY-MM-DD format in local timezone.
 * Handles both ISO date strings and other date formats.
 * Uses dayjs to preserve local timezone instead of converting to UTC.
 */
function normalizeDateToYYYYMMDD(date: string | Date): string {
  return dayjs(date).format('YYYY-MM-DD');
}

/**
 * Groups timeline entries by date (YYYY-MM-DD format).
 * Entries without dates are skipped.
 */
export function groupTimelineByDate(timelineData: JournalItem[]): TimelineGroup[] {
  const groups = new Map<string, TimelineGroup>();
  for (const item of timelineData) {
    if (!item.date) continue;
    const date = normalizeDateToYYYYMMDD(item.date);
    const group = groups.get(date);
    if (group) group.entries.push(item);
    else groups.set(date, { date, entries: [item] });
  }
  return [...groups.values()];
}
