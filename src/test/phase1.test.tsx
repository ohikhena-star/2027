import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatCurrency } from '@/lib/currency';
import { DEFAULT_PLANNING_PERIOD, formatPlanningPeriod, shiftPlanningPeriod } from '@/lib/dates';
import { localDataAdapter } from '@/services/adapters/localAdapter';
import { App } from '@/App';

describe('Phase 1 — Currency & Date Utilities', () => {
  it('formats NGN by default and supports configurable currencies', () => {
    expect(formatCurrency(35000)).toContain('₦');
    expect(formatCurrency(35000, 'NGN')).toContain('35,000');
    expect(formatCurrency(1200, 'USD')).toContain('$');
    expect(formatCurrency(1200, 'GBP')).toContain('£');
  });

  it('defaults planning period to January 2027 and navigates across years', () => {
    expect(formatPlanningPeriod(DEFAULT_PLANNING_PERIOD)).toBe('January 2027');

    const dec2026 = shiftPlanningPeriod(DEFAULT_PLANNING_PERIOD, -1);
    expect(dec2026).toEqual({ year: 2026, month: 12 });
    expect(formatPlanningPeriod(dec2026)).toBe('December 2026');

    const jan2028 = shiftPlanningPeriod(DEFAULT_PLANNING_PERIOD, 12);
    expect(jan2028).toEqual({ year: 2028, month: 1 });
    expect(formatPlanningPeriod(jan2028)).toBe('January 2028');
  });
});

describe('Phase 1 — Local Adapter Isolation & Onboarding', () => {
  it('supports Starter Template vs Blank Workspace and isolates accounts by user_id', async () => {
    const userA = await localDataAdapter.signUp({
      email: 'usera@example.com',
      password: 'password123',
      displayName: 'User A',
    });
    await localDataAdapter.applyStarterTemplate(userA.id);

    const summaryA = await localDataAdapter.getDashboardSummary(userA.id);
    const areasA = await localDataAdapter.listLifeAreas(userA.id);
    expect(areasA).toHaveLength(10);
    expect(summaryA.projectsCount).toBe(6);
    expect(summaryA.habitsCount).toBe(5);
    expect(summaryA.tasksCount).toBe(3);

    // Seeded items are editable and deletable
    const customArea = await localDataAdapter.createLifeArea(userA.id, {
      name: 'Travel',
      description: 'Solo and family trips',
    });
    const updatedArea = await localDataAdapter.updateLifeArea(userA.id, customArea.id, {
      name: 'Travel & Rest',
    });
    expect(updatedArea.name).toBe('Travel & Rest');
    await localDataAdapter.deleteLifeArea(userA.id, customArea.id);

    await localDataAdapter.signOut();

    // User B starts blank and sees none of User A's records
    const userB = await localDataAdapter.signUp({
      email: 'userb@example.com',
      password: 'password123',
      displayName: 'User B',
    });
    await localDataAdapter.startBlankWorkspace(userB.id);

    const areasB = await localDataAdapter.listLifeAreas(userB.id);
    const summaryB = await localDataAdapter.getDashboardSummary(userB.id);
    expect(areasB).toHaveLength(0);
    expect(summaryB.projectsCount).toBe(0);
    expect(summaryB.habitsCount).toBe(0);
  });
});

describe('Phase 1 — End-to-End UI Flow (Auth -> Onboarding -> Dashboard -> Settings)', () => {
  it('allows signing up, loading the Starter Template, and navigating to Dashboard & Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Wait for AuthProvider session check to settle, then switch to Create Account
    const createAccountTab = await screen.findByRole('button', { name: 'Create account' });
    await user.click(createAccountTab);
    await user.type(screen.getByLabelText(/Your name/i), 'Tolu');
    await user.type(screen.getByLabelText(/Email address/i), 'tolu@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /Create 2027 Workspace/i }));

    // Onboarding appears
    await waitFor(() => {
      expect(screen.getByText(/Choose how to begin 2027/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Load 2027 Starter Template/i }));

    // Dashboard loads with January 2027 planning period and seeded metrics
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Welcome, Tolu/i })).toBeInTheDocument();
    });
    expect(screen.getAllByText(/January 2027/i).length).toBeGreaterThan(0);
    expect(screen.getByText('.showme.')).toBeInTheDocument();
    expect(screen.getByText('Glow Desk')).toBeInTheDocument();

    // Navigate to Settings and change default currency from NGN to USD
    await user.click(screen.getAllByRole('link', { name: /Settings/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    });
    await user.selectOptions(screen.getByLabelText(/Default currency/i), 'USD');
    await user.click(screen.getByRole('button', { name: /Save Settings/i }));
    await waitFor(() => {
      expect(screen.getByText(/Currency set to USD/i)).toBeInTheDocument();
    });

    // Navigate to Life Areas and add a custom life area
    await user.click(screen.getAllByRole('link', { name: /Life Areas/i })[0]);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Life Areas' })).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /Add Life Area/i }));
    await user.type(screen.getByLabelText(/^Name/i), 'Community');
    await user.type(screen.getByLabelText(/Description/i), 'Volunteering and local impact.');
    await user.click(screen.getByRole('button', { name: /Create Life Area/i }));
    await waitFor(() => {
      expect(screen.getByText('Community')).toBeInTheDocument();
    });
  });
});
