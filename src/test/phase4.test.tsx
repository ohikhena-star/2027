import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { calculateProjectProgress } from '@/features/projects/projectHelpers';
import { localDataAdapter } from '@/services/adapters/localAdapter';
import { App } from '@/App';
import type { Milestone, Project, Task } from '@/types/domain';

describe('Phase 4 — Project Progress Calculation', () => {
  const baseProject: Project = {
    id: 'p1',
    userId: 'u1',
    lifeAreaId: 'la1',
    name: 'Weekend Cake Co.',
    description: '',
    category: 'business',
    status: 'active',
    startDate: '2027-07-01',
    targetCompletionDate: '2027-11-01',
    notes: '',
    createdAt: '',
    updatedAt: '',
  };

  it('computes combined progress from project milestones and non-cancelled tasks', () => {
    const milestones: Milestone[] = [
      {
        id: 'm1',
        userId: 'u1',
        annualGoalId: null,
        projectId: 'p1',
        title: 'Procure truck',
        targetDate: null,
        isCompleted: true,
        completedAt: '2027-07-15',
        sortOrder: 1,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const tasks: Task[] = [
      {
        id: 't1',
        userId: 'u1',
        title: 'Finalize branding',
        description: '',
        lifeAreaId: 'la1',
        projectId: 'p1',
        annualGoalId: null,
        monthlyGoalId: null,
        startDate: null,
        dueDate: null,
        plannedWeekStart: null,
        priority: 'high',
        status: 'not_started',
        estimatedMinutes: null,
        notes: '',
        originalDueDate: null,
        carryForwardCount: 0,
        lastCarriedAt: null,
        completedAt: null,
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 't2',
        userId: 'u1',
        title: 'Cancelled task',
        description: '',
        lifeAreaId: 'la1',
        projectId: 'p1',
        annualGoalId: null,
        monthlyGoalId: null,
        startDate: null,
        dueDate: null,
        plannedWeekStart: null,
        priority: 'low',
        status: 'cancelled',
        estimatedMinutes: null,
        notes: '',
        originalDueDate: null,
        carryForwardCount: 0,
        lastCarriedAt: null,
        completedAt: null,
        createdAt: '',
        updatedAt: '',
      },
    ];

    // 1 completed milestone + 1 incomplete task (cancelled ignored) = 50%
    expect(calculateProjectProgress(baseProject, milestones, tasks)).toBe(50);
    expect(calculateProjectProgress({ ...baseProject, status: 'completed' }, [], [])).toBe(100);
  });
});

describe('Phase 4 — Project Adapter CRUD & Referential Integrity', () => {
  it('deletes project milestones while keeping linked tasks intact in Planner', async () => {
    const user = await localDataAdapter.signUp({
      email: 'projects@example.com',
      password: 'password123',
      displayName: 'Projects Tester',
    });
    await localDataAdapter.applyStarterTemplate(user.id);
    const areas = await localDataAdapter.listLifeAreas(user.id);
    const projArea = areas.find((a) => a.slug === 'projects-business')!;

    const proj = await localDataAdapter.createProject(user.id, {
      lifeAreaId: projArea.id,
      name: 'New Studio',
      description: 'Personal creative studio',
      category: 'personal',
      status: 'planning',
      startDate: '2027-02-01',
      targetCompletionDate: null,
      notes: '',
    });

    await localDataAdapter.createMilestone(user.id, {
      projectId: proj.id,
      title: 'Setup workspace',
      targetDate: null,
    });
    const task = await localDataAdapter.createTask(user.id, {
      title: 'Order desk lamp',
      description: '',
      lifeAreaId: projArea.id,
      projectId: proj.id,
      annualGoalId: null,
      monthlyGoalId: null,
      startDate: null,
      dueDate: '2027-02-10',
      priority: 'low',
      estimatedMinutes: null,
      notes: '',
    });

    await localDataAdapter.deleteProject(user.id, proj.id);

    expect(await localDataAdapter.listMilestones(user.id, { projectId: proj.id })).toHaveLength(0);
    const tasks = await localDataAdapter.listTasks(user.id);
    const preservedTask = tasks.find((t) => t.id === task.id);
    expect(preservedTask).toBeDefined();
    expect(preservedTask?.projectId).toBeNull();
  });
});

describe('Phase 4 — Projects Workspace & Planner Integration UI Flow', () => {
  it('opens Glow Desk workspace, updates status, adds milestone & project task, and verifies task in Planner', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Nia');
    await user.type(screen.getByLabelText(/Email address/i), 'nia@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Nia/i })).toBeInTheDocument();
    });

    // Navigate to Projects
    await user.click(screen.getAllByRole('link', { name: /Projects/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Projects' })).toBeInTheDocument();
    });
    expect(screen.getByText('Weekend Cake Co.')).toBeInTheDocument();

    // Open Glow Desk workspace
    await user.click(screen.getByRole('link', { name: 'Glow Desk' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Glow Desk' })).toBeInTheDocument();
    });

    // Change status from On Hold -> Active
    await user.selectOptions(screen.getByLabelText(/Project status/i), 'active');

    // Add a milestone and toggle it
    await user.type(screen.getByPlaceholderText('Add project milestone...'), 'Formula review');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    await waitFor(() => {
      expect(screen.getByText('Formula review')).toBeInTheDocument();
    });

    // Add a project-linked task
    await user.click(screen.getByRole('button', { name: /Add Task/i }));
    await user.type(screen.getByLabelText(/Task title/i), 'Design lip gloss packaging');
    await user.click(screen.getByRole('button', { name: /Create Task/i }));

    await waitFor(() => {
      expect(screen.getByText('Design lip gloss packaging')).toBeInTheDocument();
    });

    // Navigate to Planner and verify task appears with Glow Desk association
    await user.click(screen.getAllByRole('link', { name: /Planner/i })[0]);
    await waitFor(() => {
      expect(screen.getByText('Design lip gloss packaging')).toBeInTheDocument();
      expect(screen.getByText('Glow Desk')).toBeInTheDocument();
    });
  });
});
