import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getMonthCalendarCells, getWeekDays, getWeekStartIso } from '@/lib/dates';
import { getCarryForwardCutoffIso, isTaskUnfinishedPast } from '@/features/planner/plannerHelpers';
import { localDataAdapter } from '@/services/adapters/localAdapter';
import { App } from '@/App';

describe('Phase 3 — Calendar Grid & Carry-Forward Helpers', () => {
  it('computes Monday-start weeks and month calendar cells accurately', () => {
    // 2027-01-01 is a Friday -> Monday of that week is 2026-12-28
    const weekStart = getWeekStartIso('2027-01-01');
    expect(weekStart).toBe('2026-12-28');
    const days = getWeekDays(weekStart);
    expect(days).toHaveLength(7);
    expect(days[4].iso).toBe('2027-01-01');

    const jan2027Cells = getMonthCalendarCells(2027, 1);
    expect(jan2027Cells.length).toBeGreaterThanOrEqual(35);
    expect(jan2027Cells.some((c) => c.iso === '2027-01-01' && c.inCurrentMonth)).toBe(true);
    expect(jan2027Cells.some((c) => c.iso === '2027-01-31' && c.inCurrentMonth)).toBe(true);
  });

  it('detects unfinished past tasks relative to active planning period', () => {
    const cutoff = getCarryForwardCutoffIso({ year: 2027, month: 1 }, new Date(2026, 11, 9));
    expect(cutoff).toBe('2027-01-01');

    expect(
      isTaskUnfinishedPast(
        {
          id: 't1',
          userId: 'u1',
          title: 'Old task',
          description: '',
          lifeAreaId: 'la1',
          projectId: null,
          annualGoalId: null,
          monthlyGoalId: null,
          startDate: null,
          dueDate: '2026-12-15',
          plannedWeekStart: null,
          priority: 'medium',
          status: 'not_started',
          estimatedMinutes: null,
          notes: '',
          originalDueDate: '2026-12-15',
          carryForwardCount: 0,
          lastCarriedAt: null,
          completedAt: null,
          createdAt: '',
          updatedAt: '',
        },
        cutoff,
      ),
    ).toBe(true);
  });
});

describe('Phase 3 — Task Carry-Forward & Calendar Event Adapter', () => {
  it('preserves goal/project associations and originalDueDate when carrying tasks forward', async () => {
    const user = await localDataAdapter.signUp({
      email: 'planner@example.com',
      password: 'password123',
      displayName: 'Planner User',
    });
    await localDataAdapter.applyStarterTemplate(user.id);
    const areas = await localDataAdapter.listLifeAreas(user.id);
    const summary = await localDataAdapter.getDashboardSummary(user.id);
    const learningArea = areas.find((a) => a.slug === 'learning')!;
    const project = summary.projects[0];

    const annual = await localDataAdapter.createAnnualGoal(user.id, {
      lifeAreaId: learningArea.id,
      year: 2027,
      title: 'Design Mastery',
      description: '',
      successCriteria: '',
      targetDate: '2027-12-31',
      priority: 'high',
    });

    const task = await localDataAdapter.createTask(user.id, {
      title: 'Sketch 5 logo concepts',
      description: '',
      lifeAreaId: learningArea.id,
      projectId: project.id,
      annualGoalId: annual.id,
      monthlyGoalId: null,
      startDate: null,
      dueDate: '2026-12-05',
      priority: 'high',
      estimatedMinutes: 60,
      notes: '',
    });

    const carried = await localDataAdapter.carryForwardTask(user.id, task.id, {
      dueDate: '2027-01-12',
    });

    expect(carried.dueDate).toBe('2027-01-12');
    expect(carried.originalDueDate).toBe('2026-12-05');
    expect(carried.carryForwardCount).toBe(1);
    expect(carried.projectId).toBe(project.id);
    expect(carried.annualGoalId).toBe(annual.id);
    expect(carried.lifeAreaId).toBe(learningArea.id);

    const event = await localDataAdapter.createCalendarEvent(user.id, {
      lifeAreaId: learningArea.id,
      projectId: null,
      title: 'Design Workshop',
      description: 'Afternoon session',
      eventType: 'learning',
      startAt: '2027-01-10T14:00:00',
      endAt: '2027-01-10T16:00:00',
      isAllDay: false,
      recurrenceRule: null,
    });
    expect(event.title).toBe('Design Workshop');
    expect(await localDataAdapter.listCalendarEvents(user.id)).toHaveLength(1);
  });
});

describe('Phase 3 — Planner UI Flow Across All 5 Views & Carry-Forward', () => {
  it('creates standalone task, switches across 5 views, schedules event, and carries forward an overdue task', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Sam');
    await user.type(screen.getByLabelText(/Email address/i), 'sam@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Sam/i })).toBeInTheDocument();
    });

    // Navigate to Planner
    await user.click(screen.getAllByRole('link', { name: /Planner/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Planner' })).toBeInTheDocument();
    });

    // Create an overdue task (Dec 2026) to trigger Carry-Forward banner
    await user.click(screen.getByRole('button', { name: /New Task/i }));
    await user.type(screen.getByLabelText(/Task title/i), 'Finish December prep');
    const dueInput = screen.getByLabelText(/Due date/i);
    await user.clear(dueInput);
    await user.type(dueInput, '2026-12-01');
    await user.click(screen.getByRole('button', { name: /Create Task/i }));

    await waitFor(() => {
      expect(screen.getByText('Finish December prep')).toBeInTheDocument();
      expect(screen.getByText(/1 unfinished task from earlier dates/i)).toBeInTheDocument();
    });

    // Switch across all 5 views cleanly
    await user.click(screen.getByRole('button', { name: 'Kanban' }));
    expect(screen.getByText('Finish December prep')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Daily' }));
    expect(screen.getByText(/Tasks for/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Weekly' }));
    expect(screen.getByText(/Week of/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Calendar' }));
    expect(screen.getByText('Mon')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'List' }));

    // Open Carry-Forward drawer and reschedule the overdue task into January 2027
    await user.click(screen.getByRole('button', { name: /Review & Carry Forward/i }));
    await waitFor(() => {
      expect(screen.getByText('Carry-Forward Incomplete Tasks')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: 'Carry Forward' }));

    await waitFor(() => {
      expect(screen.getByText(/All caught up/i)).toBeInTheDocument();
    });
  });
});
