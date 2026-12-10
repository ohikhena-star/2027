import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, PiggyBank, Plus, Trash2, TrendingUp, Wallet } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ProgressBar,
  Skeleton,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { usePreferences } from '@/context/PreferencesContext';
import { formatPlanningPeriod, formatShortDate } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { FinanceScope, SavingsGoal, Transaction } from '@/types/domain';
import {
  BudgetModal,
  InvestmentModal,
  SavingsContributionModal,
  SavingsGoalModal,
  TransactionModal,
} from './FinanceModals';
import {
  computeBudgetComparisons,
  computeMonthlyFinanceSummary,
  computeProjectFundingSummaries,
  computeSavingsGoalProgress,
  matchesYearMonth,
} from './financeHelpers';

type FinanceTab = 'transactions' | 'budgets' | 'savings' | 'investments';

/**
 * Financial Management workspace strictly separating Personal and Business finances,
 * formatted dynamically via PreferencesContext.formatCurrency.
 */
export function FinancePage() {
  const { session } = useAuth();
  const { planningPeriod } = usePlanning();
  const { formatCurrency } = usePreferences();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [scope, setScope] = useState<FinanceScope>('personal');
  const [activeTab, setActiveTab] = useState<FinanceTab>('transactions');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [savingsModalOpen, setSavingsModalOpen] = useState(false);
  const [contributingGoal, setContributingGoal] = useState<SavingsGoal | null>(null);
  const [investModalOpen, setInvestModalOpen] = useState(false);

  const defaultDateIso = `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;

  const { data: categories = [] } = useQuery({
    queryKey: ['financeCategories', userId],
    queryFn: () => dataClient.listFinanceCategories(userId),
  });
  const { data: transactions = [], isLoading: loadingTx } = useQuery({
    queryKey: ['transactions', userId],
    queryFn: () => dataClient.listTransactions(userId),
  });
  const { data: budgets = [] } = useQuery({
    queryKey: ['monthlyBudgets', userId],
    queryFn: () => dataClient.listMonthlyBudgets(userId),
  });
  const { data: savingsGoals = [] } = useQuery({
    queryKey: ['savingsGoals', userId],
    queryFn: () => dataClient.listSavingsGoals(userId),
  });
  const { data: savingsContributions = [] } = useQuery({
    queryKey: ['savingsContributions', userId],
    queryFn: () => dataClient.listSavingsContributions(userId),
  });
  const { data: investments = [] } = useQuery({
    queryKey: ['investmentsAndFunding', userId],
    queryFn: () => dataClient.listInvestmentsAndFunding(userId),
  });
  const { data: projects = [] } = useQuery({
    queryKey: ['projects', userId],
    queryFn: () => dataClient.listProjects(userId),
  });

  const deleteTx = useMutation({
    mutationFn: (id: string) => dataClient.deleteTransaction(userId, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['transactions', userId] });
      notify({ title: 'Transaction deleted', tone: 'info' });
      setDeletingTx(null);
    },
  });

  const deleteBudget = useMutation({
    mutationFn: (id: string) => dataClient.deleteMonthlyBudget(userId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['monthlyBudgets', userId] }),
  });

  const deleteInvestment = useMutation({
    mutationFn: (id: string) => dataClient.deleteInvestmentOrFunding(userId, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['investmentsAndFunding', userId] }),
  });

  const summary = computeMonthlyFinanceSummary(
    transactions,
    categories,
    scope,
    planningPeriod.year,
    planningPeriod.month,
  );
  const budgetRows = computeBudgetComparisons(
    budgets,
    transactions,
    categories,
    scope,
    planningPeriod.year,
    planningPeriod.month,
  );
  const projectSummaries = computeProjectFundingSummaries(projects, investments, transactions);

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const projMap = new Map(projects.map((p) => [p.id, p.name]));

  const scopedPeriodTransactions = transactions.filter(
    (t) =>
      t.scope === scope &&
      matchesYearMonth(t.occurredOn, planningPeriod.year, planningPeriod.month),
  );

  const maxCategorySpend = Math.max(1, ...summary.expenseByCategory.map((c) => c.amount));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Finance</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {formatPlanningPeriod(planningPeriod)} — Personal and Business finances tracked separately.
          </p>
        </div>

        {/* Strict Personal vs Business Ledger Switcher */}
        <div className="inline-flex rounded-control border border-line bg-subtle p-1">
          <button
            type="button"
            onClick={() => setScope('personal')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              scope === 'personal' ? 'bg-ink text-canvas' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Personal
          </button>
          <button
            type="button"
            onClick={() => setScope('business')}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
              scope === 'business' ? 'bg-ink text-canvas' : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Business
          </button>
        </div>
      </div>

      {/* Monthly Scoped Summary Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-ink-secondary capitalize">{scope} Income (Actual)</p>
          <p className="mt-2 text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(summary.actualIncome)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Expected: {formatCurrency(summary.expectedIncome)}
          </p>
        </Card>

        <Card>
          <p className="text-xs text-ink-secondary capitalize">{scope} Expenses (Actual)</p>
          <p className="mt-2 text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(summary.actualExpenses)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">
            Planned: {formatCurrency(summary.expectedExpenses)}
          </p>
        </Card>

        <Card>
          <p className="text-xs text-ink-secondary">Net Monthly Cashflow</p>
          <p className="mt-2 text-xl font-semibold text-ink tabular-nums">
            {formatCurrency(summary.netActual)}
          </p>
          <p className="mt-1 text-xs text-ink-secondary">{formatPlanningPeriod(planningPeriod)}</p>
        </Card>

        <Card>
          <p className="text-xs text-ink-secondary">Active Budgets</p>
          <p className="mt-2 text-xl font-semibold text-ink tabular-nums">{budgetRows.length}</p>
          <p className="mt-1 text-xs text-ink-secondary capitalize">{scope} limits</p>
        </Card>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'transactions', label: 'Income & Expenses' },
              { id: 'budgets', label: 'Budgets' },
              { id: 'savings', label: 'Savings & Emergency' },
              { id: 'investments', label: 'Investments & Project Funding' },
            ] as { id: FinanceTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-control px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-ink text-canvas'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab === 'transactions' && (
            <Button
              size="sm"
              onClick={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Record {scope === 'personal' ? 'Personal' : 'Business'} Entry
            </Button>
          )}
          {activeTab === 'budgets' && (
            <Button size="sm" onClick={() => setBudgetModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Set Budget
            </Button>
          )}
          {activeTab === 'savings' && (
            <Button size="sm" onClick={() => setSavingsModalOpen(true)}>
              <Plus className="h-4 w-4" />
              New Savings Goal
            </Button>
          )}
          {activeTab === 'investments' && (
            <Button size="sm" onClick={() => setInvestModalOpen(true)}>
              <Plus className="h-4 w-4" />
              New Allocation
            </Button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      {loadingTx ? (
        <Skeleton className="h-40" />
      ) : activeTab === 'transactions' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {scopedPeriodTransactions.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title={`No ${scope} entries for ${formatPlanningPeriod(planningPeriod)}`}
                description="Record expected or actual income and expenses to track your monthly flow."
                action={
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingTx(null);
                      setTxModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Record Entry
                  </Button>
                }
              />
            ) : (
              <Card className="p-0 overflow-hidden">
                <ul className="divide-y divide-line">
                  {scopedPeriodTransactions.map((tx) => (
                    <li key={tx.id} className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-medium text-ink">
                            {catMap.get(tx.categoryId) ?? 'Category'}
                          </span>
                          <Badge variant={tx.type === 'income' ? 'solid' : 'default'} className="capitalize">
                            {tx.type}
                          </Badge>
                          {tx.status === 'expected' && <Badge variant="muted">Expected</Badge>}
                          {tx.projectId && projMap.get(tx.projectId) && (
                            <Badge variant="muted">{projMap.get(tx.projectId)}</Badge>
                          )}
                        </div>
                        <p className="text-xs text-ink-secondary truncate">
                          {formatShortDate(tx.occurredOn)}
                          {tx.description ? ` · ${tx.description}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold text-ink tabular-nums">
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTx(tx);
                            setTxModalOpen(true);
                          }}
                          aria-label="Edit transaction"
                          className="p-1 text-ink-secondary hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTx(tx)}
                          aria-label="Delete transaction"
                          className="p-1 text-ink-secondary hover:text-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          {/* Monochromatic Category Spend Chart */}
          <Card className="space-y-4 h-fit">
            <CardHeader
              title="Expense Breakdown"
              description={`Actual ${scope} spending in ${formatPlanningPeriod(planningPeriod)}`}
            />
            {summary.expenseByCategory.length === 0 ? (
              <p className="text-xs text-ink-secondary">No actual expenses recorded this month.</p>
            ) : (
              <div className="space-y-3">
                {summary.expenseByCategory.map((item) => (
                  <div key={item.categoryId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-ink truncate">{item.categoryName}</span>
                      <span className="font-medium text-ink tabular-nums">
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-subtle border border-line overflow-hidden">
                      <div
                        className="h-full bg-ink rounded-full"
                        style={{ width: `${Math.round((item.amount / maxCategorySpend) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : activeTab === 'budgets' ? (
        budgetRows.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title={`No ${scope} budgets for ${formatPlanningPeriod(planningPeriod)}`}
            description="Set monthly spending limits per category to compare planned vs actual spending."
            action={
              <Button size="sm" onClick={() => setBudgetModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Set Budget
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {budgetRows.map((row) => (
              <Card key={row.budget.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{row.categoryName}</h3>
                    <p className="text-xs text-ink-secondary">
                      Spent {formatCurrency(row.spentAmount)} of {formatCurrency(row.limitAmount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={row.remaining < 0 ? 'solid' : 'muted'}>
                      {row.remaining < 0
                        ? `Over by ${formatCurrency(Math.abs(row.remaining))}`
                        : `${formatCurrency(row.remaining)} left`}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => deleteBudget.mutate(row.budget.id)}
                      aria-label={`Remove ${row.categoryName} budget`}
                      className="p-1 text-ink-secondary hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <ProgressBar value={Math.min(100, row.percentUsed)} showValue />
              </Card>
            ))}
          </div>
        )
      ) : activeTab === 'savings' ? (
        savingsGoals.length === 0 ? (
          <EmptyState
            icon={PiggyBank}
            title="No savings goals yet"
            description="Create targets for general savings, your emergency fund, or independence readiness."
            action={
              <Button size="sm" onClick={() => setSavingsModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Savings Goal
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {savingsGoals.map((goal) => {
              const { totalSaved, percent } = computeSavingsGoalProgress(goal, savingsContributions);
              return (
                <Card key={goal.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="muted" className="mb-1.5 capitalize">
                        {goal.goalType.replace('_', ' ')}
                      </Badge>
                      <h3 className="text-sm font-semibold text-ink">{goal.name}</h3>
                      <p className="text-xs text-ink-secondary">
                        {formatCurrency(totalSaved)} saved of {formatCurrency(goal.targetAmount)}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setContributingGoal(goal)}>
                      + Contribute
                    </Button>
                  </div>
                  <ProgressBar value={percent} showValue />
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Project Funding vs Expenditure */}
          {projects.length > 0 && (
            <Card>
              <CardHeader
                title="Project Funding & Business Expenditure"
                description="Allocated funds compared against actual business expenses per project."
              />
              <div className="divide-y divide-line">
                {projectSummaries.map((ps) => (
                  <div key={ps.project.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink">{ps.project.name}</span>
                    <div className="flex flex-wrap items-center gap-4 text-ink-secondary tabular-nums">
                      <span>Allocated: {formatCurrency(ps.allocatedFunding)}</span>
                      <span>Spent: {formatCurrency(ps.businessSpent)}</span>
                      <span className="font-medium text-ink">
                        Balance: {formatCurrency(ps.remainingFunding)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Investments & Funding Log */}
          {investments.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No investments or project funding recorded"
              description="Track investment allocations or allocate funding to your projects."
              action={
                <Button size="sm" onClick={() => setInvestModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Record Allocation
                </Button>
              }
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <ul className="divide-y divide-line">
                {investments.map((inv) => (
                  <li key={inv.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-medium text-ink">{inv.name}</span>
                        <Badge variant="default">
                          {inv.entryType === 'project_funding' ? 'Project Funding' : 'Investment'}
                        </Badge>
                        {inv.projectId && projMap.get(inv.projectId) && (
                          <Badge variant="muted">{projMap.get(inv.projectId)}</Badge>
                        )}
                      </div>
                      <p className="text-xs text-ink-secondary">
                        {formatShortDate(inv.allocatedOn)}
                        {inv.allocationCategory ? ` · ${inv.allocationCategory}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {formatCurrency(inv.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteInvestment.mutate(inv.id)}
                        aria-label="Delete allocation"
                        className="p-1 text-ink-secondary hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {/* Modals */}
      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        scope={scope}
        defaultDateIso={defaultDateIso}
        editingTransaction={editingTx}
        categories={categories}
        projects={projects}
      />

      <BudgetModal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        scope={scope}
        year={planningPeriod.year}
        month={planningPeriod.month}
        categories={categories}
      />

      <SavingsGoalModal open={savingsModalOpen} onClose={() => setSavingsModalOpen(false)} />

      <SavingsContributionModal
        goal={contributingGoal}
        defaultDateIso={defaultDateIso}
        onClose={() => setContributingGoal(null)}
      />

      <InvestmentModal
        open={investModalOpen}
        onClose={() => setInvestModalOpen(false)}
        defaultDateIso={defaultDateIso}
        projects={projects}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        onClose={() => setDeletingTx(null)}
        onConfirm={() => deletingTx && deleteTx.mutate(deletingTx.id)}
        title="Delete transaction?"
        description="This financial record will be permanently removed."
        confirmLabel="Delete"
        loading={deleteTx.isPending}
      />
    </div>
  );
}
