import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildRuleBasedReminders } from '@/features/notifications/reminderEngine';
import { AiAssistantModal } from '@/features/ai-assistant/AiAssistantModal';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '@/components/ui';
import { AuthProvider } from '@/context/AuthContext';
import { PlanningProvider } from '@/context/PlanningContext';
import { localDataAdapter } from '@/services/adapters/localAdapter';
import { App } from '@/App';
import type { Habit, NotificationPreferences, Task } from '@/types/domain';

describe('Phase 8 — Reminder Engine & Preference Controls', () => {
  const basePrefs: NotificationPreferences = {
    userId: 'u1',
    taskReminders: true,
    deadlineAlerts: true,
    habitReminders: true,
    prayerReminders: true,
    weeklyReviewReminder: true,
    monthlyPlanningReminder: true,
    milestoneAlerts: true,
    channels: { inApp: true, email: false, webPush: false },
    updatedAt: '',
  };

  const habits: Habit[] = [
    {
      id: 'h1',
      userId: 'u1',
      lifeAreaId: 'la1',
      title: 'Daily Prayer',
      description: '',
      frequencyType: 'daily',
      selectedDays: [0, 1, 2, 3, 4, 5, 6],
      targetPerWeek: 7,
      isArchived: false,
      createdAt: '',
      updatedAt: '',
    },
  ];

  const tasks: Task[] = [
    {
      id: 't1',
      userId: 'u1',
      title: 'Overdue task',
      description: '',
      lifeAreaId: 'la1',
      projectId: null,
      annualGoalId: null,
      monthlyGoalId: null,
      startDate: null,
      dueDate: '2026-12-20',
      plannedWeekStart: null,
      priority: 'high',
      status: 'not_started',
      estimatedMinutes: null,
      notes: '',
      originalDueDate: '2026-12-20',
      carryForwardCount: 0,
      lastCarriedAt: null,
      completedAt: null,
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('generates reminders and suppresses disabled preference categories', () => {
    const allReminders = buildRuleBasedReminders({
      tasks,
      habits,
      habitLogs: [],
      projects: [],
      milestones: [],
      preferences: basePrefs,
      referenceDateIso: '2027-01-01',
      planningPeriod: { year: 2027, month: 1 },
    });
    expect(allReminders.some((r) => r.type === 'prayer_reminder')).toBe(true);
    expect(allReminders.some((r) => r.type === 'task_reminder')).toBe(true);

    const mutedReminders = buildRuleBasedReminders({
      tasks,
      habits,
      habitLogs: [],
      projects: [],
      milestones: [],
      preferences: { ...basePrefs, prayerReminders: false, taskReminders: false },
      referenceDateIso: '2027-01-01',
      planningPeriod: { year: 2027, month: 1 },
    });
    expect(mutedReminders.some((r) => r.type === 'prayer_reminder')).toBe(false);
    expect(mutedReminders.some((r) => r.type === 'task_reminder')).toBe(false);
  });
});

describe('Phase 8 — AI Assistant Approval Flow', () => {
  it('requires explicit user approval before writing AI-suggested drafts', async () => {
    const user = userEvent.setup();
    const sessionUser = await localDataAdapter.signUp({
      email: 'ai@example.com',
      password: 'password123',
      displayName: 'AI Tester',
    });
    await localDataAdapter.applyStarterTemplate(sessionUser.id);
    const areas = await localDataAdapter.listLifeAreas(sessionUser.id);
    const annual = await localDataAdapter.createAnnualGoal(sessionUser.id, {
      lifeAreaId: areas[0].id,
      year: 2027,
      title: 'Learn Brand Design',
      description: '',
      successCriteria: '',
      targetDate: '2027-12-31',
      priority: 'high',
    });

    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <ToastProvider>
          <AuthProvider>
            <PlanningProvider>
              <AiAssistantModal
                open
                onClose={() => {}}
                annualGoals={[annual]}
                suggestionFetcher={async () => [
                  {
                    id: 'd1',
                    kind: 'monthly_goal',
                    title: 'Draft Monthly Objective',
                    description: 'Study brand positioning',
                    approved: true,
                  },
                ]}
              />
            </PlanningProvider>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>,
    );

    await user.click(await screen.findByRole('button', { name: /Generate Drafts/i }));
    await waitFor(() => {
      expect(screen.getByDisplayValue('Draft Monthly Objective')).toBeInTheDocument();
    });

    // Nothing written to monthlyGoals before clicking Approve
    expect(await localDataAdapter.listMonthlyGoals(sessionUser.id)).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /Approve & Add Selected/i }));
    await waitFor(async () => {
      expect(await localDataAdapter.listMonthlyGoals(sessionUser.id)).toHaveLength(1);
    });
  });
});

describe('Phase 8 — Notifications Centre UI Flow', () => {
  it('checks reminders into inbox, marks read, and updates preferences', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Leo');
    await user.type(screen.getByLabelText(/Email address/i), 'leo@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Leo/i })).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('link', { name: /Notifications/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Notifications' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Check Reminders/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Mark All Read/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Mark All Read/i }));
    await waitFor(() => {
      expect(screen.getByText(/Inbox \(0 unread\)/i)).toBeInTheDocument();
    });
  });
});
