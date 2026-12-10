import type { AnnualGoal, GoalStatus, Milestone, MonthlyGoal, Priority } from '@/types/domain';

export const GOAL_STATUS_OPTIONS: { value: GoalStatus; label: string }[] = [
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'paused', label: 'Paused' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export function formatGoalStatus(status: GoalStatus): string {
  return GOAL_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
}

export function formatPriority(priority: Priority): string {
  return PRIORITY_OPTIONS.find((p) => p.value === priority)?.label ?? priority;
}

/**
 * Computes deterministic 0-100 progress for an annual goal from its milestones,
 * falling back to linked monthly goals or status when no milestones exist.
 */
export function calculateAnnualGoalProgress(
  goal: AnnualGoal,
  milestones: Milestone[],
  monthlyGoals: MonthlyGoal[],
): number {
  if (goal.status === 'completed') return 100;

  const goalMilestones = milestones.filter((m) => m.annualGoalId === goal.id);
  if (goalMilestones.length > 0) {
    const done = goalMilestones.filter((m) => m.isCompleted).length;
    return Math.round((done / goalMilestones.length) * 100);
  }

  const linkedMonthly = monthlyGoals.filter(
    (mg) => mg.annualGoalId === goal.id && mg.status !== 'cancelled',
  );
  if (linkedMonthly.length > 0) {
    const done = linkedMonthly.filter((mg) => mg.status === 'completed').length;
    return Math.round((done / linkedMonthly.length) * 100);
  }

  return goal.status === 'in_progress' ? 25 : 0;
}
