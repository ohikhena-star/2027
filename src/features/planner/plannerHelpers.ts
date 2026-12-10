import type { CalendarEventType, PlanningPeriod, Priority, Task, TaskStatus } from '@/types/domain';
import { toIsoDateString } from '@/lib/dates';

export const TASK_STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const TASK_PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const EVENT_TYPE_OPTIONS: { value: CalendarEventType; label: string }[] = [
  { value: 'meeting', label: 'Meeting' },
  { value: 'learning', label: 'Learning Session' },
  { value: 'outing', label: 'Outing / Experience' },
  { value: 'appointment', label: 'Personal Appointment' },
  { value: 'milestone', label: 'Project Milestone' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'other', label: 'Other' },
];

export function formatTaskStatus(status: TaskStatus): string {
  return TASK_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
}

export function formatEventType(type: CalendarEventType): string {
  return EVENT_TYPE_OPTIONS.find((t) => t.value === type)?.label ?? type;
}

/**
 * Computes the reference cutoff ISO date for identifying unfinished past tasks:
 * uses the later of actualToday or the first day of the active planning period.
 */
export function getCarryForwardCutoffIso(planningPeriod: PlanningPeriod, actualToday: Date = new Date()): string {
  const actualIso = toIsoDateString(actualToday);
  const periodStartIso = `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;
  return actualIso > periodStartIso ? actualIso : periodStartIso;
}

/**
 * Returns true if a task is incomplete and its due date is strictly before cutoffIso.
 */
export function isTaskUnfinishedPast(task: Task, cutoffIso: string): boolean {
  const isIncomplete = task.status === 'not_started' || task.status === 'in_progress';
  return isIncomplete && Boolean(task.dueDate) && task.dueDate! < cutoffIso;
}

/**
 * Extracts the YYYY-MM-DD local date portion of a CalendarEvent startAt timestamp.
 */
export function getEventDateIso(startAt: string): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(startAt) && startAt.length === 10) {
    return startAt;
  }
  const date = new Date(startAt);
  if (Number.isNaN(date.getTime())) return startAt.slice(0, 10);
  return toIsoDateString(date);
}
