import { addDaysToIso, parseIsoDate } from '@/lib/dates';
import type { Habit, HabitLog } from '@/types/domain';

export const WEEKDAY_OPTIONS = [
  { value: 0, short: 'Sun', label: 'Sunday' },
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
];

export function isHabitScheduledOnDay(habit: Habit, dateIso: string): boolean {
  if (habit.frequencyType === 'daily' || habit.frequencyType === 'weekly_target') {
    return true;
  }
  const dayOfWeek = parseIsoDate(dateIso).getDay();
  return habit.selectedDays.includes(dayOfWeek);
}

export function formatHabitFrequency(habit: Habit): string {
  if (habit.frequencyType === 'daily') return 'Daily';
  if (habit.frequencyType === 'weekly_target') {
    return `${habit.targetPerWeek ?? 3}× / week`;
  }
  const names = habit.selectedDays
    .slice()
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_OPTIONS.find((w) => w.value === d)?.short ?? '');
  return names.join(', ') || 'Custom days';
}

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  weeklyRate: number;
  monthlyRate: number;
  monthlyCompletions: number;
}

/**
 * Computes current streak, best streak, 7-day consistency, and monthly consistency for a habit.
 */
export function calculateHabitStats(
  habit: Habit,
  logs: HabitLog[],
  referenceDateIso: string,
  year: number,
  month: number,
): HabitStats {
  const completedDates = new Set(
    logs.filter((l) => l.habitId === habit.id && l.completed).map((l) => l.logDate),
  );

  // Current streak: walk backwards from referenceDateIso (allowing today to be pending)
  let currentStreak = 0;
  let cursor = referenceDateIso;
  if (isHabitScheduledOnDay(habit, cursor) && !completedDates.has(cursor)) {
    cursor = addDaysToIso(cursor, -1);
  }
  for (let i = 0; i < 365; i++) {
    if (isHabitScheduledOnDay(habit, cursor)) {
      if (completedDates.has(cursor)) {
        currentStreak++;
      } else {
        break;
      }
    }
    cursor = addDaysToIso(cursor, -1);
  }

  // Best streak across all logged dates
  let bestStreak = currentStreak;
  if (completedDates.size > 0) {
    const sorted = Array.from(completedDates).sort();
    const earliest = sorted[0];
    const latest = sorted[sorted.length - 1] > referenceDateIso ? sorted[sorted.length - 1] : referenceDateIso;
    let run = 0;
    let scan = earliest;
    for (let i = 0; i < 400 && scan <= latest; i++) {
      if (isHabitScheduledOnDay(habit, scan)) {
        if (completedDates.has(scan)) {
          run++;
          if (run > bestStreak) bestStreak = run;
        } else {
          run = 0;
        }
      }
      scan = addDaysToIso(scan, 1);
    }
  }

  // Weekly rate (7 days ending at referenceDateIso)
  let weeklyScheduled = 0;
  let weeklyDone = 0;
  for (let i = 0; i < 7; i++) {
    const dayIso = addDaysToIso(referenceDateIso, -i);
    if (isHabitScheduledOnDay(habit, dayIso)) {
      weeklyScheduled++;
    }
    if (completedDates.has(dayIso)) {
      weeklyDone++;
    }
  }
  const weeklyRate =
    habit.frequencyType === 'weekly_target'
      ? Math.min(100, Math.round((weeklyDone / Math.max(1, habit.targetPerWeek ?? 3)) * 100))
      : weeklyScheduled > 0
        ? Math.round((weeklyDone / weeklyScheduled) * 100)
        : 0;

  // Monthly rate for the selected (year, month)
  const daysInMonth = new Date(year, month, 0).getDate();
  let monthlyScheduled = 0;
  let monthlyCompletions = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dayIso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (isHabitScheduledOnDay(habit, dayIso)) {
      monthlyScheduled++;
    }
    if (completedDates.has(dayIso)) {
      monthlyCompletions++;
    }
  }
  const monthlyRate =
    habit.frequencyType === 'weekly_target'
      ? Math.min(
          100,
          Math.round((monthlyCompletions / Math.max(1, (habit.targetPerWeek ?? 3) * 4)) * 100),
        )
      : monthlyScheduled > 0
        ? Math.round((monthlyCompletions / monthlyScheduled) * 100)
        : 0;

  return {
    currentStreak,
    bestStreak,
    weeklyRate,
    monthlyRate,
    monthlyCompletions,
  };
}
