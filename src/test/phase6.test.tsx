import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  computeBudgetComparisons,
  computeMonthlyFinanceSummary,
  computeProjectFundingSummaries,
} from '@/features/finance/financeHelpers';
import { App } from '@/App';
import type {
  FinanceCategory,
  InvestmentOrFunding,
  MonthlyBudget,
  Project,
  Transaction,
} from '@/types/domain';

describe('Phase 6 — Personal vs Business Finance Isolation & Calculations', () => {
  const categories: FinanceCategory[] = [
    { id: 'c1', userId: 'u1', name: 'Courses', kind: 'expense', scope: 'personal', createdAt: '', updatedAt: '' },
    { id: 'c2', userId: 'u1', name: 'Procurement', kind: 'expense', scope: 'business', createdAt: '', updatedAt: '' },
    { id: 'c3', userId: 'u1', name: 'Consulting', kind: 'income', scope: 'business', createdAt: '', updatedAt: '' },
  ];

  const transactions: Transaction[] = [
    {
      id: 't1',
      userId: 'u1',
      scope: 'personal',
      type: 'expense',
      categoryId: 'c1',
      projectId: null,
      amount: 35000,
      status: 'actual',
      occurredOn: '2027-01-10',
      description: 'Chike Illustration Course',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 't2',
      userId: 'u1',
      scope: 'business',
      type: 'expense',
      categoryId: 'c2',
      projectId: 'p1',
      amount: 120000,
      status: 'actual',
      occurredOn: '2027-01-12',
      description: 'Truck deposit',
      createdAt: '',
      updatedAt: '',
    },
    {
      id: 't3',
      userId: 'u1',
      scope: 'business',
      type: 'income',
      categoryId: 'c3',
      projectId: 'p1',
      amount: 250000,
      status: 'expected',
      occurredOn: '2027-01-25',
      description: 'Client retainer',
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('keeps personal and business totals strictly isolated', () => {
    const personal = computeMonthlyFinanceSummary(transactions, categories, 'personal', 2027, 1);
    expect(personal.actualExpenses).toBe(35000);
    expect(personal.actualIncome).toBe(0);
    expect(personal.expectedIncome).toBe(0);

    const business = computeMonthlyFinanceSummary(transactions, categories, 'business', 2027, 1);
    expect(business.actualExpenses).toBe(120000);
    expect(business.expectedIncome).toBe(250000);
    expect(business.actualIncome).toBe(0);
  });

  it('computes budget vs actual and project funding balances accurately', () => {
    const budgets: MonthlyBudget[] = [
      {
        id: 'b1',
        userId: 'u1',
        scope: 'personal',
        categoryId: 'c1',
        year: 2027,
        month: 1,
        limitAmount: 50000,
        createdAt: '',
        updatedAt: '',
      },
    ];
    const comparison = computeBudgetComparisons(budgets, transactions, categories, 'personal', 2027, 1);
    expect(comparison).toHaveLength(1);
    expect(comparison[0].spentAmount).toBe(35000);
    expect(comparison[0].remaining).toBe(15000);
    expect(comparison[0].percentUsed).toBe(70);

    const projects: Project[] = [
      {
        id: 'p1',
        userId: 'u1',
        lifeAreaId: null,
        name: 'Weekend Cake Co.',
        description: '',
        category: 'business',
        status: 'planning',
        startDate: null,
        targetCompletionDate: null,
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ];
    const funding: InvestmentOrFunding[] = [
      {
        id: 'i1',
        userId: 'u1',
        entryType: 'project_funding',
        projectId: 'p1',
        name: 'Seed capital',
        allocationCategory: 'CapEx',
        amount: 500000,
        allocatedOn: '2027-01-05',
        notes: '',
        createdAt: '',
        updatedAt: '',
      },
    ];
    const projSummaries = computeProjectFundingSummaries(projects, funding, transactions);
    expect(projSummaries[0].allocatedFunding).toBe(500000);
    expect(projSummaries[0].businessSpent).toBe(120000);
    expect(projSummaries[0].remainingFunding).toBe(380000);
  });
});

describe('Phase 6 — Finance UI Flow & Dynamic Currency Switching', () => {
  it('records personal expense, isolates business ledger, sets budget, and updates currency via Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Kemi');
    await user.type(screen.getByLabelText(/Email address/i), 'kemi@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Kemi/i })).toBeInTheDocument();
    });

    // Navigate to Finance
    await user.click(screen.getAllByRole('link', { name: /Finance/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Finance' })).toBeInTheDocument();
    });

    // Record Personal Expense of 35,000 (default NGN)
    await user.click(screen.getByRole('button', { name: /Record Personal Entry/i }));
    await user.type(screen.getByLabelText(/Amount/i), '35000');
    await user.click(screen.getByRole('button', { name: /^Record$/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/₦35,000/).length).toBeGreaterThan(0);
    });

    // Switch to Business scope -> Personal expense must NOT appear in Business ledger
    await user.click(screen.getByRole('button', { name: 'Business' }));
    await waitFor(() => {
      expect(screen.getByText(/No business entries for January 2027/i)).toBeInTheDocument();
    });

    // Switch back to Personal and change currency to USD in Settings
    await user.click(screen.getByRole('button', { name: 'Personal' }));
    await user.click(screen.getAllByRole('link', { name: /Settings/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    });
    await user.selectOptions(screen.getByLabelText(/Default currency/i), 'USD');
    await user.click(screen.getByRole('button', { name: /Save Settings/i }));
    await waitFor(() => {
      expect(screen.getByText(/Currency set to USD/i)).toBeInTheDocument();
    });

    // Return to Finance -> amounts now format in USD ($)
    await user.click(screen.getAllByRole('link', { name: /Finance/i })[0]);
    await waitFor(() => {
      expect(screen.getAllByText(/\$35,000/).length).toBeGreaterThan(0);
    });
  });
});
