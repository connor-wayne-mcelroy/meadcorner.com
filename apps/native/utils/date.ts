import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export function formatDate(date: Date | string, format = 'MMM D, YYYY'): string {
  return dayjs(date).format(format);
}

export function formatRelative(date: Date | string): string {
  return dayjs(date).fromNow();
}

export function daysBetween(
  start: Date | string,
  end: Date | string = new Date()
): number {
  const startDate = dayjs(start).startOf('day');
  const endDate = dayjs(end).startOf('day');
  return endDate.diff(startDate, 'day');
}

export function compareDesc(a: Date | string, b: Date | string): number {
  return dayjs(b).valueOf() - dayjs(a).valueOf();
}
