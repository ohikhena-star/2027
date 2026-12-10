import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { calculateHabitStats } from '@/features/habits/habitHelpers';
import { localDataAdapter } from '@/services/adapters/localAdapter';
import { App } from '@/App';
import type { Habit, HabitLog } from '@/types/domain';

describe('Phase 5 — Habit Streaks & Consistency Stats', () => {
  const dailyHabit: Habit = {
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
  };

  it('computes current streak, best streak, and monthly consistency accurately', () => {
    const logs: HabitLog[] = ['2027-01-01', '2027-01-02', '2027-01-03'].map((d, idx) => ({
      id: `l${idx}`,
      userId: 'u1',
      habitId: 'h1',
      logDate: d,
      completed: true,
      notes: '',
      createdAt: '',
      updatedAt: '',
    }));

    const stats = calculateHabitStats(dailyHabit, logs, '2027-01-03', 2027, 1);
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.monthlyCompletions).toBe(3);
    expect(stats.monthlyRate).toBe(Math.round((3 / 31) * 100));
  });
});

describe('Phase 5 — Habit Adapter Idempotency & Archiving', () => {
  it('toggles habit logs idempotently and preserves logs when archived', async () => {
    const user = await localDataAdapter.signUp({
      email: 'habits@example.com',
      password: 'password123',
      displayName: 'Habits Tester',
    });
    await localDataAdapter.applyStarterTemplate(user.id);

    const habits = await localDataAdapter.listHabits(user.id);
    expect(habits).toHaveLength(5);

    const prayer = habits.find((h) => h.title === 'Daily Prayer')!;
    const createdLog = await localDataAdapter.toggleHabitLog(user.id, prayer.id, '2027-01-01');
    expect(createdLog).not.toBeNull();
    expect(await localDataAdapter.listHabitLogs(user.id)).toHaveLength(1);

    // Toggling same date again removes the log cleanly without duplicates
    const removedLog = await localDataAdapter.toggleHabitLog(user.id, prayer.id, '2027-01-01');
    expect(removedLog).toBeNull();
    expect(await localDataAdapter.listHabitLogs(user.id)).toHaveLength(0);

    // Re-log and archive
    await localDataAdapter.toggleHabitLog(user.id, prayer.id, '2027-01-01');
    const archived = await localDataAdapter.updateHabit(user.id, prayer.id, { isArchived: true });
    expect(archived.isArchived).toBe(true);
    expect(await localDataAdapter.listHabitLogs(user.id)).toHaveLength(1);
  });
});

describe('Phase 5 — Habits UI Flow (Check-in, Streaks, Monthly Grid, Archive)', () => {
  it('checks in on a habit, switches to monthly consistency, creates a habit, and archives it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await user.type(screen.getByLabelText(/Your name/i), 'Zoe');
    await user.type(screen.getByLabelText(/Email address/i), 'zoe@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));
    await user.click(await screen.findByRole('button', { name: /Load 2027 Starter Template/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Zoe/i })).toBeInTheDocument();
    });

    await user.click(screen.getAllByRole('link', { name: /Habits/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Habits' })).toBeInTheDocument();
    });
    expect(screen.getByText('Daily Prayer')).toBeInTheDocument();

    // Toggle Daily Prayer on 2027-01-01
    await user.click(screen.getByRole('button', { name: /Toggle Daily Prayer for 2027-01-01/i }));
    await waitFor(() => {
      expect(screen.getByText('1d streak')).toBeInTheDocument();
    });

    // Switch to Monthly Consistency view
    await user.click(screen.getByRole('button', { name: 'Monthly Consistency' }));
    expect(screen.getByText(/1 completions in January 2027/i)).toBeInTheDocument();

    // Switch back to Weekly Check-In and create a new habit
    await user.click(screen.getByRole('button', { name: 'Weekly Check-In' }));
    await user.click(screen.getByRole('button', { name: /New Habit/i }));
    await user.type(screen.getByLabelText(/Habit title/i), 'Evening Walk');
    await user.click(screen.getByRole('button', { name: /Create Habit/i }));

    await waitFor(() => {
      expect(screen.getByText('Evening Walk')).toBeInTheDocument();
    });

    // Archive Evening Walk
    await user.click(screen.getByRole('button', { name: 'Archive Evening Walk' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Archived \(1\)/i })).toBeInTheDocument();
    });
  });
});
