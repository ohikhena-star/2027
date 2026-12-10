import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  FolderKanban,
  Plus,
  Repeat,
  Target,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, ProgressBar, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { usePreferences } from '@/context/PreferencesContext';
import { TransactionModal } from '@/features/finance/FinanceModals';
import { calculateAnnualGoalProgress } from '@/features/goals/goalHelpers';
import { calculateHabitStats } from '@/features/habits/habitHelpers';
import { JournalEntryModal } from '@/features/journal/JournalEntryModal';
import { TaskModal } from '@/features/planner/TaskModal';
import { getEventDateIso } from '@/features/planner/plannerHelpers';
import { formatShortDate, isCurrentRealPeriod, toIsoDateString } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { TaskStatus } from '@/types/domain';

/**
 * Live central Dashboard prioritizing Today's overview, Progress, Upcoming items, and Quick Actions.
 */
export function DashboardPage() {
  const { session, profile } = useAuth();
  const { actualToday, actualTodayLabel, planningPeriod, planningPeriodLabel, isActualCurrentMonth } =
    usePlanning();
  const { currencyCode, formatCurrency } = usePreferences();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);

  const activeReferenceIso = isCurrentRealPeriod(planningPeriod, actualToday)
    ? toIsoDateString(actualToday)
    : `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;

  const { data: summary, isLoading } = useQuery({
    queryKey: ['dashboardSummary', userId],
    queryFn: () => dataClient.getDashboardSummary(userId),
  });
  const { data: lifeAreas = [] } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });
  const { data: milestones = [] } = useQuery({
    queryKey: ['milestones', userId],
    queryFn: () => dataClient.listMilestones(userId),
  });
  const { data: financeCategories = [] } = useQuery({
    queryKey: ['financeCategories', userId],
    queryFn: () => dataClient.listFinanceCategories(userId),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
      queryClient.invalidateQueries({ queryKey: ['habitLogs', userId] }),
    ]);
  };

  const toggleTask = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      dataClient.updateTask(userId, id, { status }),
    onSuccess: invalidateAll,
  });

  const toggleHabit = useMutation({
    mutationFn: (habitId: string) =>
      dataClient.toggleHabitLog(userId, habitId, activeReferenceIso),
    onSuccess: invalidateAll,
  });

  const annualGoals = summary?.annualGoals ?? [];
  const monthlyGoals = summary?.monthlyGoals ?? [];
  const projects = summary?.projects ?? [];
  const habits = summary?.habits ?? [];
  const habitLogs = summary?.habitLogs ?? [];
  const tasks = summary?.tasks ?? [];
  const events = summary?.calendarEvents ?? [];

  const activeAnnualGoals = annualGoals.filter(
    (g) => g.year === planningPeriod.year && g.status !== 'cancelled',
  );
  const completedAnnualGoals = activeAnnualGoals.filter((g) => g.status === 'completed').length;
  const avgAnnualProgress =
    activeAnnualGoals.length > 0
      ? Math.round(
          activeAnnualGoals.reduce(
            (sum, g) => sum + calculateAnnualGoalProgress(g, milestones, monthlyGoals),
            0,
          ) / activeAnnualGoals.length,
        )
      : 0;

  const periodMonthlyGoals = monthlyGoals.filter(
    (g) =>
      g.year === planningPeriod.year &&
      g.month === planningPeriod.month &&
      g.status !== 'cancelled',
  );
  const completedMonthlyGoals = periodMonthlyGoals.filter((g) => g.status === 'completed').length;

  const pendingTasks = tasks.filter((t) => t.status === 'not_started' || t.status === 'in_progress');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const todayTasks = tasks.filter((t) => t.dueDate === activeReferenceIso);
  const todayEvents = events.filter((e) => getEventDateIso(e.startAt) === activeReferenceIso);

  const upcomingTasks = pendingTasks
    .filter((t) => t.dueDate && t.dueDate >= activeReferenceIso)
    .slice(0, 4);
  const upcomingEvents = events
    .filter((e) => getEventDateIso(e.startAt) >= activeReferenceIso)
    .slice(0, 4);

  const habitLogSet = new Set(
    habitLogs.filter((l) => l.completed).map((l) => `${l.habitId}:${l.logDate}`),
  );
  const avgHabitConsistency =
    habits.length > 0
      ? Math.round(
          habits.reduce(
            (sum, h) =>
              sum +
              calculateHabitStats(h, habitLogs, activeReferenceIso, planningPeriod.year, planningPeriod.month)
                .weeklyRate,
            0,
          ) / habits.length,
        )
      : 0;

  const activeAreas = lifeAreas.filter((a) => a.isActive);

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Actions */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Today: {actualTodayLabel}
            </span>
            <span>·</span>
            <Badge variant={isActualCurrentMonth ? 'solid' : 'default'}>
              Planning: {planningPeriodLabel}
            </Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Welcome{profile?.displayName ? `, ${profile.displayName}` : ''}
          </h1>
          <p className="text-sm text-ink-secondary">
            {profile?.welcomeMessage || 'Intentional steps, meaningful progress.'}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setTaskModalOpen(true)} disabled={activeAreas.length === 0}>
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setNoteModalOpen(true)}>
            <BookOpen className="h-3.5 w-3.5" />
            Add Note
          </Button>
          <Link to="/goals">
            <Button variant="secondary" size="sm">
              <Target className="h-3.5 w-3.5" />
              Create Goal
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={() => setExpenseModalOpen(true)}>
            <Wallet className="h-3.5 w-3.5" />
            Record Expense
          </Button>
        </div>
      </section>

      {/* Progress Snapshot Cards */}
      <section aria-label="Progress overview" className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)
        ) : (
          <>
            <Card className="space-y-2">
              <div className="flex items-center justify-between text-ink-secondary">
                <span className="text-xs font-medium">{planningPeriod.year} Goals</span>
                <Target className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <p className="text-2xl font-semibold text-ink">
                {completedAnnualGoals} / {activeAnnualGoals.length}
              </p>
              <ProgressBar value={avgAnnualProgress} />
            </Card>

            <Card className="space-y-2">
              <div className="flex items-center justify-between text-ink-secondary">
                <span className="text-xs font-medium">{planningPeriodLabel}</span>
                <Calendar className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <p className="text-2xl font-semibold text-ink">
                {completedMonthlyGoals} / {periodMonthlyGoals.length}
              </p>
              <p className="text-xs text-ink-secondary">Monthly objectives</p>
            </Card>

            <Card className="space-y-2">
              <div className="flex items-center justify-between text-ink-secondary">
                <span className="text-xs font-medium">Habit Consistency</span>
                <Repeat className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <p className="text-2xl font-semibold text-ink">{avgHabitConsistency}%</p>
              <ProgressBar value={avgHabitConsistency} />
            </Card>

            <Card className="space-y-2">
              <div className="flex items-center justify-between text-ink-secondary">
                <span className="text-xs font-medium">Tasks</span>
                <FolderKanban className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <p className="text-2xl font-semibold text-ink">
                {completedTasks.length} / {tasks.length}
              </p>
              <p className="text-xs text-ink-secondary">{pendingTasks.length} pending</p>
            </Card>
          </>
        )}
      </section>

      {/* Today's Overview & Habit Check-in */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={`Focus for ${formatShortDate(activeReferenceIso)}`}
            description="Scheduled activities and tasks due on this date."
            action={
              <Link to="/planner" className="text-xs font-medium text-ink hover:underline inline-flex items-center gap-1">
                Planner <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {todayTasks.length === 0 && todayEvents.length === 0 ? (
            <p className="text-xs text-ink-secondary py-4">
              Nothing scheduled specifically for {formatShortDate(activeReferenceIso)}. Use Add Task or Planner to plan
              your day.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {todayEvents.map((evt) => (
                <li key={evt.id} className="py-2.5 flex items-center justify-between gap-2">
                  <span className="text-sm text-ink truncate">{evt.title}</span>
                  <Badge variant="muted" className="capitalize">
                    {evt.eventType}
                  </Badge>
                </li>
              ))}
              {todayTasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        toggleTask.mutate({ id: task.id, status: done ? 'not_started' : 'completed' })
                      }
                      className="flex items-center gap-2.5 text-left min-w-0"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span className={`text-sm truncate ${done ? 'line-through text-ink-secondary' : 'text-ink'}`}>
                        {task.title}
                      </span>
                    </button>
                    <Badge variant={task.priority === 'high' ? 'solid' : 'muted'} className="capitalize">
                      {task.priority}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Log Habits"
            description={`Quick check-in for ${formatShortDate(activeReferenceIso)}.`}
            action={
              <Link to="/habits" className="text-xs font-medium text-ink hover:underline inline-flex items-center gap-1">
                All Habits <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {habits.length === 0 ? (
            <EmptyState
              icon={Repeat}
              title="No habits yet"
              description="Create recurring habits in the Habits workspace."
              action={
                <Link to="/habits">
                  <Button size="sm">Open Habits</Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {habits.slice(0, 6).map((habit) => {
                const done = habitLogSet.has(`${habit.id}:${activeReferenceIso}`);
                return (
                  <li key={habit.id} className="py-2.5 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleHabit.mutate(habit.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span className="text-sm font-medium text-ink truncate">{habit.title}</span>
                    </button>
                    <Badge variant={done ? 'solid' : 'muted'}>{done ? 'Done' : 'Pending'}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Upcoming & Projects */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Upcoming Deadlines & Events"
            description="Next scheduled tasks and calendar commitments."
            action={
              <Link to="/planner" className="text-xs font-medium text-ink hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {upcomingTasks.length === 0 && upcomingEvents.length === 0 ? (
            <p className="text-xs text-ink-secondary py-4">No upcoming deadlines or events scheduled.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcomingEvents.map((evt) => (
                <li key={evt.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink truncate">{evt.title}</span>
                  <span className="text-ink-secondary shrink-0">
                    {formatShortDate(getEventDateIso(evt.startAt))}
                  </span>
                </li>
              ))}
              {upcomingTasks.map((task) => (
                <li key={task.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-ink truncate">{task.title}</span>
                  <span className="text-ink-secondary shrink-0">
                    {task.dueDate ? formatShortDate(task.dueDate) : 'Unscheduled'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Active Projects"
            description="Business ventures and personal project workspaces."
            action={
              <Link to="/projects" className="text-xs font-medium text-ink hover:underline inline-flex items-center gap-1">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects yet"
              description="Create a project workspace or load the Starter Template in Settings."
              action={
                <Link to="/projects">
                  <Button size="sm">Create Project</Button>
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {projects.map((project) => (
                <li key={project.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${project.id}`}
                      className="text-sm font-medium text-ink hover:underline truncate block"
                    >
                      {project.name}
                    </Link>
                    <p className="text-xs text-ink-secondary truncate">{project.description}</p>
                  </div>
                  <Badge variant={project.status === 'active' ? 'solid' : 'muted'} className="shrink-0 capitalize">
                    {project.status.replace('_', ' ')}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Phase 8 Status Footer Card */}
      <Card subtle>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-ink">2027 Personal Operating System Ready</p>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Goals, Planner, Projects, Habits, Finance ({currencyCode}: {formatCurrency(35000)}), Journal,
              In-App Notifications, and extensible AI Assistant are all active.
            </p>
          </div>
          <Badge variant="default">Phase 8 / 9</Badge>
        </div>
      </Card>

      {/* Quick Action Modals */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        editingTask={null}
        defaultDueDate={activeReferenceIso}
        lifeAreas={lifeAreas}
        projects={projects}
        annualGoals={annualGoals}
        monthlyGoals={monthlyGoals}
      />

      <JournalEntryModal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        editingEntry={null}
        defaultDateIso={activeReferenceIso}
        defaultType="note"
        lifeAreas={lifeAreas}
      />

      <TransactionModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        scope="personal"
        defaultDateIso={activeReferenceIso}
        editingTransaction={null}
        categories={financeCategories}
        projects={projects}
      />
    </div>
  );
}
