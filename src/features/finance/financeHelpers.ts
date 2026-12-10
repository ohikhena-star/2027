import type {
  FinanceCategory,
  FinanceScope,
  InvestmentOrFunding,
  MonthlyBudget,
  Project,
  SavingsContribution,
  SavingsGoal,
  Transaction,
} from '@/types/domain';

export function matchesYearMonth(isoDate: string, year: number, month: number): boolean {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return isoDate.startsWith(prefix);
}

export interface MonthlyFinanceSummary {
  expectedIncome: number;
  actualIncome: number;
  expectedExpenses: number;
  actualExpenses: number;
  netActual: number;
  expenseByCategory: { categoryId: string; categoryName: string; amount: number }[];
}

/**
 * Computes monthly totals strictly isolated to the given FinanceScope ('personal' | 'business').
 */
export function computeMonthlyFinanceSummary(
  transactions: Transaction[],
  categories: FinanceCategory[],
  scope: FinanceScope,
  year: number,
  month: number,
): MonthlyFinanceSummary {
  const scoped = transactions.filter(
    (t) => t.scope === scope && matchesYearMonth(t.occurredOn, year, month),
  );

  let expectedIncome = 0;
  let actualIncome = 0;
  let expectedExpenses = 0;
  let actualExpenses = 0;
  const catTotals = new Map<string, number>();

  for (const t of scoped) {
    if (t.type === 'income') {
      if (t.status === 'expected') expectedIncome += t.amount;
      else actualIncome += t.amount;
    } else {
      if (t.status === 'expected') expectedExpenses += t.amount;
      else {
        actualExpenses += t.amount;
        catTotals.set(t.categoryId, (catTotals.get(t.categoryId) ?? 0) + t.amount);
      }
    }
  }

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const expenseByCategory = Array.from(catTotals.entries())
    .map(([categoryId, amount]) => ({
      categoryId,
      categoryName: catMap.get(categoryId) ?? 'Uncategorized',
      amount,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    expectedIncome,
    actualIncome,
    expectedExpenses,
    actualExpenses,
    netActual: actualIncome - actualExpenses,
    expenseByCategory,
  };
}

export interface BudgetComparison {
  budget: MonthlyBudget;
  categoryName: string;
  limitAmount: number;
  spentAmount: number;
  percentUsed: number;
  remaining: number;
}

export function computeBudgetComparisons(
  budgets: MonthlyBudget[],
  transactions: Transaction[],
  categories: FinanceCategory[],
  scope: FinanceScope,
  year: number,
  month: number,
): BudgetComparison[] {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const scopedBudgets = budgets.filter(
    (b) => b.scope === scope && b.year === year && b.month === month,
  );
  const actualExpenses = transactions.filter(
    (t) =>
      t.scope === scope &&
      t.type === 'expense' &&
      t.status === 'actual' &&
      matchesYearMonth(t.occurredOn, year, month),
  );

  return scopedBudgets.map((budget) => {
    const spentAmount = actualExpenses
      .filter((t) => t.categoryId === budget.categoryId)
      .reduce((sum, t) => sum + t.amount, 0);
    const percentUsed =
      budget.limitAmount > 0 ? Math.round((spentAmount / budget.limitAmount) * 100) : 0;

    return {
      budget,
      categoryName: catMap.get(budget.categoryId) ?? 'Category',
      limitAmount: budget.limitAmount,
      spentAmount,
      percentUsed,
      remaining: budget.limitAmount - spentAmount,
    };
  });
}

export function computeSavingsGoalProgress(
  goal: SavingsGoal,
  contributions: SavingsContribution[],
): { totalSaved: number; percent: number } {
  const totalSaved = contributions
    .filter((c) => c.savingsGoalId === goal.id)
    .reduce((sum, c) => sum + c.amount, 0);
  const percent = goal.targetAmount > 0 ? Math.min(100, Math.round((totalSaved / goal.targetAmount) * 100)) : 0;
  return { totalSaved, percent };
}

export interface ProjectFundingSummary {
  project: Project;
  allocatedFunding: number;
  businessSpent: number;
  remainingFunding: number;
}

export function computeProjectFundingSummaries(
  projects: Project[],
  investmentsAndFunding: InvestmentOrFunding[],
  transactions: Transaction[],
): ProjectFundingSummary[] {
  return projects.map((project) => {
    const allocatedFunding = investmentsAndFunding
      .filter((i) => i.entryType === 'project_funding' && i.projectId === project.id)
      .reduce((sum, i) => sum + i.amount, 0);
    const businessSpent = transactions
      .filter(
        (t) =>
          t.scope === 'business' &&
          t.type === 'expense' &&
          t.status === 'actual' &&
          t.projectId === project.id,
      )
      .reduce((sum, t) => sum + t.amount, 0);
    return {
      project,
      allocatedFunding,
      businessSpent,
      remainingFunding: allocatedFunding - businessSpent,
    };
  });
}
