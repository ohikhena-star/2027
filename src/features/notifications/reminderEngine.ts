import { addDaysToIso, formatPlanningPeriod } from '@/lib/dates';
import type {
  Habit,
  HabitLog,
  Milestone,
  NotificationPreferences,
  NotificationType,
  PlanningPeriod,
  Project,
  Task,
} from '@/types/domain';

export interface GeneratedReminder {
  key: string;
  type: NotificationType;
  title: string;
  body: string;
  entityType?: string;
  entityId?: string;
}

/**
 * Generates actionable in-app reminders strictly respecting the user's NotificationPreferences.
 */
export function buildRuleBasedReminders(params: {
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  projects: Project[];
  milestones: Milestone[];
  preferences: NotificationPreferences;
  referenceDateIso: string;
  planningPeriod: PlanningPeriod;
}): GeneratedReminder[] {
  const {
    tasks,
    habits,
    habitLogs,
    projects,
    milestones,
    preferences,
    referenceDateIso,
    planningPeriod,
  } = params;

  if (!preferences.channels.inApp) return [];

  const reminders: GeneratedReminder[] = [];
  const soonCutoff = addDaysToIso(referenceDateIso, 2);

  // 1. Task & Deadline Reminders
  for (const task of tasks) {
    if (task.status === 'completed' || task.status === 'cancelled' || !task.dueDate) continue;
    if (task.dueDate < referenceDateIso && preferences.taskReminders) {
      reminders.push({
        key: `task-overdue-${task.id}`,
        type: 'task_reminder',
        title: `Overdue task: ${task.title}`,
        body: `Originally due ${task.dueDate}. Reschedule via Carry-Forward or update status.`,
        entityType: 'task',
        entityId: task.id,
      });
    } else if (
      task.dueDate >= referenceDateIso &&
      task.dueDate <= soonCutoff &&
      preferences.deadlineAlerts
    ) {
      reminders.push({
        key: `task-due-${task.id}`,
        type: 'deadline_alert',
        title: `Upcoming deadline: ${task.title}`,
        body: `Due on ${task.dueDate}.`,
        entityType: 'task',
        entityId: task.id,
      });
    }
  }

  // 2. Habit & Prayer Reminders
  const loggedToday = new Set(
    habitLogs.filter((l) => l.completed && l.logDate === referenceDateIso).map((l) => l.habitId),
  );
  for (const habit of habits) {
    if (habit.isArchived || loggedToday.has(habit.id)) continue;
    const isPrayer = habit.title.toLowerCase().includes('prayer');
    if (isPrayer && preferences.prayerReminders) {
      reminders.push({
        key: `prayer-${habit.id}-${referenceDateIso}`,
        type: 'prayer_reminder',
        title: `Prayer reminder: ${habit.title}`,
        body: `Pending check-in for ${referenceDateIso}.`,
        entityType: 'habit',
        entityId: habit.id,
      });
    } else if (!isPrayer && preferences.habitReminders) {
      reminders.push({
        key: `habit-${habit.id}-${referenceDateIso}`,
        type: 'habit_reminder',
        title: `Habit check-in: ${habit.title}`,
        body: `Not yet logged for ${referenceDateIso}.`,
        entityType: 'habit',
        entityId: habit.id,
      });
    }
  }

  // 3. Project Milestone Alerts
  if (preferences.milestoneAlerts) {
    const projectMap = new Map(projects.map((p) => [p.id, p.name]));
    for (const ms of milestones) {
      if (ms.isCompleted || !ms.projectId || !ms.targetDate) continue;
      if (ms.targetDate <= soonCutoff) {
        reminders.push({
          key: `milestone-${ms.id}`,
          type: 'milestone_alert',
          title: `Project milestone: ${ms.title}`,
          body: `${projectMap.get(ms.projectId) ?? 'Project'} milestone target is ${ms.targetDate}.`,
          entityType: 'milestone',
          entityId: ms.id,
        });
      }
    }
  }

  // 4. Weekly & Monthly Review Prompts
  if (preferences.weeklyReviewReminder) {
    reminders.push({
      key: `weekly-review-${referenceDateIso}`,
      type: 'weekly_review',
      title: 'Weekly planning & review',
      body: 'Review completed tasks and adjust priorities for the week ahead.',
    });
  }

  if (preferences.monthlyPlanningReminder) {
    reminders.push({
      key: `monthly-plan-${planningPeriod.year}-${planningPeriod.month}`,
      type: 'monthly_planning',
      title: `${formatPlanningPeriod(planningPeriod)} planning check-in`,
      body: 'Review your monthly objectives, budgets, and Monthly Review reflections.',
    });
  }

  return reminders;
}
