import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { calculateAnnualGoalProgress } from '@/features/goals/goalHelpers';
import { localDataAdapter } from '@/services/adapters/localAdapter';
import { App } from '@/App';
import type { AnnualGoal, Milestone, MonthlyGoal } from '@/types/domain';

describe('Phase 2 — Goal Progress Calculation', () => {
  const baseGoal: AnnualGoal = {
    id: 'g1',
    userId: 'u1',
    lifeAreaId: 'la1',
    year: 2027,
    title: 'Develop strong brand design skills',
    description: '',
    successCriteria: '',
    targetDate: '2027-12-31',
    priority: 'high',
    status: 'in_progress',
    createdAt: '',
    updatedAt: '',
  };

  it('computes progress from milestones first, then linked monthly goals', () => {
    const milestones: Milestone[] = [
      {
        id: 'm1',
        userId: 'u1',
        annualGoalId: 'g1',
        projectId: null,
        title: 'Strategy module',
        targetDate: null,
        isCompleted: true,
        completedAt: '2027-01-10',
        sortOrder: 1,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'm2',
        userId: 'u1',
        annualGoalId: 'g1',
        projectId: null,
        title: 'Case study',
        targetDate: null,
        isCompleted: false,
        completedAt: null,
        sortOrder: 2,
        createdAt: '',
        updatedAt: '',
      },
    ];

    expect(calculateAnnualGoalProgress(baseGoal, milestones, [])).toBe(50);

    const monthlyGoals: MonthlyGoal[] = [
      {
        id: 'mg1',
        userId: 'u1',
        annualGoalId: 'g1',
        lifeAreaId: 'la1',
        year: 2027,
        month: 1,
        title: 'Brand research',
        description: '',
        deadline: null,
        priority: 'high',
        status: 'completed',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'mg2',
        userId: 'u1',
        annualGoalId: 'g1',
        lifeAreaId: 'la1',
        year: 2027,
        month: 2,
        title: 'Visual identity',
        description: '',
        deadline: null,
        priority: 'medium',
        status: 'not_started',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'mg3',
        userId: 'u1',
        annualGoalId: 'g1',
        lifeAreaId: 'la1',
        year: 2027,
        month: 3,
        title: 'Cancelled scope',
        description: '',
        deadline: null,
        priority: 'low',
        status: 'cancelled',
        createdAt: '',
        updatedAt: '',
      },
    ];

    // Without milestones, falls back to non-cancelled monthly goals (1/2 = 50%)
    expect(calculateAnnualGoalProgress(baseGoal, [], monthlyGoals)).toBe(50);

    // Completed status always returns 100%
    expect(calculateAnnualGoalProgress({ ...baseGoal, status: 'completed' }, [], [])).toBe(100);
  });
});

describe('Phase 2 — Goal Adapter Hierarchy & Referential Integrity', () => {
  it('links milestones and monthly goals, and preserves standalone monthly goals if annual goal is deleted', async () => {
    const user = await localDataAdapter.signUp({
      email: 'goals-test@example.com',
      password: 'password123',
      displayName: 'Goals Tester',
    });
    await localDataAdapter.applyStarterTemplate(user.id);
    const areas = await localDataAdapter.listLifeAreas(user.id);
    const learningArea = areas.find((a) => a.slug === 'learning')!;

    const annual = await localDataAdapter.createAnnualGoal(user.id, {
      lifeAreaId: learningArea.id,
      year: 2027,
      title: 'Master Brand Design',
      description: 'Focus on strategy and identity.',
      successCriteria: '3 full case studies published.',
      targetDate: '2027-12-31',
      priority: 'high',
    });

    const ms = await localDataAdapter.createMilestone(user.id, {
      annualGoalId: annual.id,
      title: 'Finish Brand Design Roadmap',
      targetDate: '2027-03-31',
    });
    expect(ms.isCompleted).toBe(false);
    const toggled = await localDataAdapter.updateMilestone(user.id, ms.id, { isCompleted: true });
    expect(toggled.isCompleted).toBe(true);

    const monthly = await localDataAdapter.createMonthlyGoal(user.id, {
      annualGoalId: annual.id,
      lifeAreaId: learningArea.id,
      year: 2027,
      month: 1,
      title: 'Complete brand strategy & research',
      description: '',
      deadline: '2027-01-31',
      priority: 'high',
    });
    expect(monthly.annualGoalId).toBe(annual.id);

    // Deleting annual goal removes its milestones but preserves monthly goal as standalone
    await localDataAdapter.deleteAnnualGoal(user.id, annual.id);
    expect(await localDataAdapter.listMilestones(user.id, { annualGoalId: annual.id })).toHaveLength(0);
    const remainingMonthly = await localDataAdapter.listMonthlyGoals(user.id, { year: 2027, month: 1 });
    expect(remainingMonthly).toHaveLength(1);
    expect(remainingMonthly[0].annualGoalId).toBeNull();
  });
});

describe('Phase 2 — My Goals End-to-End UI Flow', () => {
  it('creates an annual goal, checks off a milestone, adds a monthly objective, and navigates months', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Ada');
    await user.type(screen.getByLabelText(/Email address/i), 'ada@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Ada/i })).toBeInTheDocument();
    });

    // Navigate to My Goals
    await user.click(screen.getAllByRole('link', { name: /My Goals/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'My Goals' })).toBeInTheDocument();
    });

    // Create Annual Goal
    await user.click(screen.getByRole('button', { name: /New Annual Goal/i }));
    await user.type(screen.getByLabelText(/Goal title/i), 'Develop strong brand design skills');
    await user.type(screen.getByLabelText(/Success criteria/i), 'Complete 3 brand identity projects');
    await user.click(screen.getByRole('button', { name: /Create Annual Goal/i }));

    await waitFor(() => {
      expect(screen.getByText('Develop strong brand design skills')).toBeInTheDocument();
    });

    // Add 2 milestones and toggle 1 -> 50% progress
    const milestoneInput = screen.getByPlaceholderText('Add a milestone...');
    await user.type(milestoneInput, 'Study brand positioning');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    await waitFor(() => {
      expect(screen.getByText('Study brand positioning')).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText('Add a milestone...'), 'Publish brand case study');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    await waitFor(() => {
      expect(screen.getByText('Publish brand case study')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Study brand positioning'));
    await waitFor(() => {
      expect(screen.getAllByText('50%').length).toBeGreaterThanOrEqual(2);
    });

    // Add linked Monthly Objective for January 2027
    await user.click(screen.getByRole('button', { name: /Add Monthly Objective/i }));
    await user.type(screen.getByLabelText(/Objective title/i), 'Complete brand strategy and research');
    await user.click(screen.getByRole('button', { name: /Create Objective/i }));

    await waitFor(() => {
      expect(screen.getByText('Complete brand strategy and research')).toBeInTheDocument();
    });
    expect(screen.getByText(/Annual Goal:/i)).toBeInTheDocument();

    // Navigate back to December 2026 via Planning Period switcher -> monthly objectives scope updates to 0
    await user.click(screen.getByRole('button', { name: /Previous planning month/i }));
    await waitFor(() => {
      expect(screen.getByText(/No monthly objectives for December 2026/i)).toBeInTheDocument();
    });

    // Navigate forward back to January 2027 -> objective reappears
    await user.click(screen.getByRole('button', { name: /Next planning month/i }));
    await waitFor(() => {
      expect(screen.getByText('Complete brand strategy and research')).toBeInTheDocument();
    });
  });
});
