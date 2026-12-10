import { computeMonthlyFinanceSummary, matchesYearMonth } from '@/features/finance/financeHelpers';
import { calculateHabitStats } from '@/features/habits/habitHelpers';
import type {
  FinanceCategory,
  Habit,
  HabitLog,
  JournalEntryType,
  LifeArea,
  MonthlyGoal,
  Project,
  Task,
  Transaction,
} from '@/types/domain';

export const JOURNAL_TYPE_OPTIONS: { value: JournalEntryType; label: string }[] = [
  { value: 'daily', label: 'Daily Entry' },
  { value: 'gratitude', label: 'Gratitude' },
  { value: 'prayer', label: 'Prayer Journal' },
  { value: 'win', label: 'Daily Win' },
  { value: 'challenge', label: 'Challenge' },
  { value: 'lesson', label: 'Lesson Learned' },
  { value: 'note', label: 'Personal Note' },
];

export function formatJournalType(type: JournalEntryType): string {
  return JOURNAL_TYPE_OPTIONS.find((t) => t.value === type)?.label ?? type;
}

export interface MonthlyReviewMetrics {
  goalsCompleted: number;
  goalsNotCompleted: number;
  tasksCompleted: number;
  tasksCarriedForward: number;
  habitCompletions: number;
  habitConsistencyPercent: number;
  personalIncome: number;
  personalExpenses: number;
  businessIncome: number;
  businessExpenses: number;
  learningTasksCompleted: number;
  learningTasksTotal: number;
  activeProjectsCount: number;
  completedProjectsCount: number;
}

/**
 * Aggregates live cross-module metrics for any selected month/year.
 */
export function computeMonthlyReviewMetrics(params: {
  year: number;
  month: number;
  monthlyGoals: MonthlyGoal[];
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  transactions: Transaction[];
  financeCategories: FinanceCategory[];
  projects: Project[];
  lifeAreas: LifeArea[];
}): MonthlyReviewMetrics {
  const {
    year,
    month,
    monthlyGoals,
    tasks,
    habits,
    habitLogs,
    transactions,
    financeCategories,
    projects,
    lifeAreas,
  } = params;

  const periodGoals = monthlyGoals.filter(
    (g) => g.year === year && g.month === month && g.status !== 'cancelled',
  );
  const goalsCompleted = periodGoals.filter((g) => g.status === 'completed').length;
  const goalsNotCompleted = periodGoals.length - goalsCompleted;

  const periodTasks = tasks.filter(
    (t) =>
      (t.dueDate && matchesYearMonth(t.dueDate, year, month)) ||
      (t.completedAt && matchesYearMonth(t.completedAt.slice(0, 10), year, month)),
  );
  const tasksCompleted = periodTasks.filter((t) => t.status === 'completed').length;
  const tasksCarriedForward = tasks.filter(
    (t) =>
      t.carryForwardCount > 0 &&
      ((t.originalDueDate && matchesYearMonth(t.originalDueDate, year, month)) ||
        (t.dueDate && matchesYearMonth(t.dueDate, year, month))),
  ).length;

  const activeHabits = habits.filter((h) => !h.isArchived);
  const refIso = `${year}-${String(month).padStart(2, '0')}-${String(new Date(year, month, 0).getDate()).padStart(2, '0')}`;
  let habitCompletions = 0;
  let rateSum = 0;
  for (const h of activeHabits) {
    const stats = calculateHabitStats(h, habitLogs, refIso, year, month);
    habitCompletions += stats.monthlyCompletions;
    rateSum += stats.monthlyRate;
  }
  const habitConsistencyPercent =
    activeHabits.length > 0 ? Math.round(rateSum / activeHabits.length) : 0;

  const personalFinance = computeMonthlyFinanceSummary(
    transactions,
    financeCategories,
    'personal',
    year,
    month,
  );
  const businessFinance = computeMonthlyFinanceSummary(
    transactions,
    financeCategories,
    'business',
    year,
    month,
  );

  const learningAreaIds = new Set(
    lifeAreas
      .filter((a) => a.slug === 'learning' || a.name.toLowerCase().includes('learning'))
      .map((a) => a.id),
  );
  const learningTasks = periodTasks.filter((t) => learningAreaIds.has(t.lifeAreaId));
  const learningTasksCompleted = learningTasks.filter((t) => t.status === 'completed').length;

  return {
    goalsCompleted,
    goalsNotCompleted,
    tasksCompleted,
    tasksCarriedForward,
    habitCompletions,
    habitConsistencyPercent,
    personalIncome: personalFinance.actualIncome,
    personalExpenses: personalFinance.actualExpenses,
    businessIncome: businessFinance.actualIncome,
    businessExpenses: businessFinance.actualExpenses,
    learningTasksCompleted,
    learningTasksTotal: learningTasks.length,
    activeProjectsCount: projects.filter((p) => p.status === 'active').length,
    completedProjectsCount: projects.filter((p) => p.status === 'completed').length,
  };
}
