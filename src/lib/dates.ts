import type { PlanningPeriod } from '@/types/domain';

export const DEFAULT_PLANNING_PERIOD: PlanningPeriod = {
  year: 2027,
  month: 1, // January 2027
};

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Formats a PlanningPeriod (e.g. "January 2027").
 */
export function formatPlanningPeriod(period: PlanningPeriod): string {
  return `${MONTH_NAMES[period.month - 1]} ${period.year}`;
}

/**
 * Moves a PlanningPeriod forward or backward by a given number of months across year boundaries.
 */
export function shiftPlanningPeriod(period: PlanningPeriod, deltaMonths: number): PlanningPeriod {
  const totalMonths = period.year * 12 + (period.month - 1) + deltaMonths;
  const year = Math.floor(totalMonths / 12);
  const month = (((totalMonths % 12) + 12) % 12) + 1;
  return { year, month };
}

/**
 * Formats the real current date for display alongside the active planning period.
 */
export function formatActualDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Returns the YYYY-MM-DD local date string for a Date instance.
 */
export function toIsoDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks whether the active planning period matches the real-world current month/year.
 */
export function isCurrentRealPeriod(period: PlanningPeriod, today: Date = new Date()): boolean {
  return period.year === today.getFullYear() && period.month === today.getMonth() + 1;
}

/**
 * Parses a YYYY-MM-DD string into a local Date without UTC offset drift.
 */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Shifts a YYYY-MM-DD date string by deltaDays and returns a YYYY-MM-DD string.
 */
export function addDaysToIso(iso: string, deltaDays: number): string {
  const date = parseIsoDate(iso);
  date.setDate(date.getDate() + deltaDays);
  return toIsoDateString(date);
}

/**
 * Returns the Monday YYYY-MM-DD start of the week containing the given YYYY-MM-DD date.
 */
export function getWeekStartIso(iso: string): string {
  const date = parseIsoDate(iso);
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return toIsoDateString(date);
}

/**
 * Returns 7 consecutive day descriptors starting at weekStartIso (Monday..Sunday).
 */
export function getWeekDays(weekStartIso: string) {
  const shortDayFormatter = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
  const shortLabelFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  return Array.from({ length: 7 }, (_, i) => {
    const iso = addDaysToIso(weekStartIso, i);
    const date = parseIsoDate(iso);
    return {
      iso,
      dayName: shortDayFormatter.format(date),
      dayNumber: date.getDate(),
      label: shortLabelFormatter.format(date),
    };
  });
}

/**
 * Builds Monday-first calendar grid cells for a given year and 1-indexed month.
 */
export function getMonthCalendarCells(year: number, month: number) {
  const firstOfMonth = new Date(year, month - 1, 1);
  const firstDay = firstOfMonth.getDay(); // 0 = Sun..6 = Sat
  const leadingDays = firstDay === 0 ? 6 : firstDay - 1;
  const gridStart = new Date(year, month - 1, 1 - leadingDays);

  const daysInMonth = new Date(year, month, 0).getDate();
  const totalCells = leadingDays + daysInMonth > 35 ? 42 : 35;

  return Array.from({ length: totalCells }, (_, i) => {
    const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    return {
      iso: toIsoDateString(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month - 1 && cellDate.getFullYear() === year,
    };
  });
}

/**
 * Formats a YYYY-MM-DD date concisely (e.g. "Jan 15, 2027").
 */
export function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parseIsoDate(iso));
}

/**
 * Formats an ISO timestamp's local time (e.g. "09:30").
 */
export function formatTimeLabel(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}
