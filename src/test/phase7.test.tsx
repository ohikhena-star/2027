import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { computeMonthlyReviewMetrics } from '@/features/journal/journalHelpers';
import { App } from '@/App';
import type { Habit, HabitLog, LifeArea, MonthlyGoal, Project, Task } from '@/types/domain';

describe('Phase 7 — Monthly Review Aggregator', () => {
  it('computes goals, carry-forwards, habits, learning, and project counts for the selected month', () => {
    const lifeAreas: LifeArea[] = [
      { id: 'la-learn', userId: 'u1', name: 'Learning', slug: 'learning', description: '', sortOrder: 1, isActive: true, createdAt: '', updatedAt: '' },
    ];
    const monthlyGoals: MonthlyGoal[] = [
      { id: 'mg1', userId: 'u1', annualGoalId: null, lifeAreaId: 'la-learn', year: 2027, month: 1, title: 'Brand research', description: '', deadline: null, priority: 'high', status: 'completed', createdAt: '', updatedAt: '' },
      { id: 'mg2', userId: 'u1', annualGoalId: null, lifeAreaId: 'la-learn', year: 2027, month: 1, title: 'Color study', description: '', deadline: null, priority: 'medium', status: 'in_progress', createdAt: '', updatedAt: '' },
    ];
    const tasks: Task[] = [
      { id: 't1', userId: 'u1', title: 'Watch lesson', description: '', lifeAreaId: 'la-learn', projectId: null, annualGoalId: null, monthlyGoalId: 'mg1', startDate: null, dueDate: '2027-01-10', plannedWeekStart: null, priority: 'medium', status: 'completed', estimatedMinutes: 30, notes: '', originalDueDate: '2027-01-10', carryForwardCount: 0, lastCarriedAt: null, completedAt: '2027-01-10T10:00:00Z', createdAt: '', updatedAt: '' },
      { id: 't2', userId: 'u1', title: 'Carry task', description: '', lifeAreaId: 'la-learn', projectId: null, annualGoalId: null, monthlyGoalId: null, startDate: null, dueDate: '2027-01-15', plannedWeekStart: null, priority: 'low', status: 'not_started', estimatedMinutes: null, notes: '', originalDueDate: '2027-01-02', carryForwardCount: 1, lastCarriedAt: '2027-01-11T00:00:00Z', completedAt: null, createdAt: '', updatedAt: '' },
    ];
    const habits: Habit[] = [
      { id: 'h1', userId: 'u1', lifeAreaId: 'la-learn', title: 'Reading', description: '', frequencyType: 'daily', selectedDays: [0, 1, 2, 3, 4, 5, 6], targetPerWeek: 7, isArchived: false, createdAt: '', updatedAt: '' },
    ];
    const habitLogs: HabitLog[] = [
      { id: 'l1', userId: 'u1', habitId: 'h1', logDate: '2027-01-01', completed: true, notes: '', createdAt: '', updatedAt: '' },
    ];
    const projects: Project[] = [
      { id: 'p1', userId: 'u1', lifeAreaId: null, name: 'OMEU HQ', description: '', category: 'business', status: 'active', startDate: null, targetCompletionDate: null, notes: '', createdAt: '', updatedAt: '' },
    ];

    const metrics = computeMonthlyReviewMetrics({
      year: 2027,
      month: 1,
      monthlyGoals,
      tasks,
      habits,
      habitLogs,
      transactions: [],
      financeCategories: [],
      projects,
      lifeAreas,
    });

    expect(metrics.goalsCompleted).toBe(1);
    expect(metrics.goalsNotCompleted).toBe(1);
    expect(metrics.tasksCompleted).toBe(1);
    expect(metrics.tasksCarriedForward).toBe(1);
    expect(metrics.habitCompletions).toBe(1);
    expect(metrics.learningTasksCompleted).toBe(1);
    expect(metrics.learningTasksTotal).toBe(2);
    expect(metrics.activeProjectsCount).toBe(1);
  });
});

describe('Phase 7 — Dashboard Quick Actions & Journal/Monthly Review UI Flow', () => {
  it('uses Dashboard quick actions and saves a Journal entry and Monthly Review', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Maya');
    await user.type(screen.getByLabelText(/Email address/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Maya/i })).toBeInTheDocument();
    });

    // Quick Action: Add Task from Dashboard
    await user.click(screen.getByRole('button', { name: /Add Task/i }));
    await user.type(screen.getByLabelText(/Task title/i), 'Plan January priorities');
    await user.click(screen.getByRole('button', { name: /Create Task/i }));
    await waitFor(() => {
      expect(screen.getAllByText('Plan January priorities').length).toBeGreaterThanOrEqual(1);
    });

    // Quick Action: Add Note from Dashboard
    await user.click(screen.getByRole('button', { name: /Add Note/i }));
    await user.type(screen.getByLabelText(/Reflection \/ Note/i), 'Grateful for a calm start to 2027.');
    await user.click(screen.getByRole('button', { name: /Save Entry/i }));

    // Navigate to Journal and verify note appears
    await user.click(screen.getAllByRole('link', { name: /Journal/i })[0]);
    await waitFor(() => {
      expect(screen.getByText('Grateful for a calm start to 2027.')).toBeInTheDocument();
    });

    // Switch to Monthly Review tab and save reflection
    await user.click(screen.getByRole('button', { name: /Monthly Review — January 2027/i }));
    await user.type(screen.getByLabelText(/Monthly summary & highlights/i), 'Strong start on design learning.');
    await user.click(screen.getByRole('button', { name: /Save Monthly Review/i }));
    await waitFor(() => {
      expect(screen.getByText(/January 2027 review saved/i)).toBeInTheDocument();
    });
  }, 15000);
});
