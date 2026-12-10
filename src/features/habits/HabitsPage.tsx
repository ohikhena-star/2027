import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Check, Flame, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ProgressBar,
  Select,
  Skeleton,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { formatPlanningPeriod, getWeekDays, getWeekStartIso, isCurrentRealPeriod, toIsoDateString } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { Habit } from '@/types/domain';
import { HabitModal } from './HabitModal';
import { calculateHabitStats, formatHabitFrequency } from './habitHelpers';

type HabitsView = 'weekly' | 'monthly';

/**
 * Dedicated Habits & Routines workspace with daily completion, streaks,
 * weekly check-in grid, monthly consistency matrix, and archiving.
 */
export function HabitsPage() {
  const { session } = useAuth();
  const { actualToday, planningPeriod } = usePlanning();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [view, setView] = useState<HabitsView>('weekly');
  const [showArchived, setShowArchived] = useState(false);
  const [areaFilter, setAreaFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);

  const activeReferenceIso = isCurrentRealPeriod(planningPeriod, actualToday)
    ? toIsoDateString(actualToday)
    : `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;

  const [selectedDateIso, setSelectedDateIso] = useState(activeReferenceIso);

  const { data: habits = [], isLoading: loadingHabits } = useQuery({
    queryKey: ['habits', userId],
    queryFn: () => dataClient.listHabits(userId),
  });
  const { data: habitLogs = [], isLoading: loadingLogs } = useQuery({
    queryKey: ['habitLogs', userId],
    queryFn: () => dataClient.listHabitLogs(userId),
  });
  const { data: lifeAreas = [] } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['habits', userId] }),
      queryClient.invalidateQueries({ queryKey: ['habitLogs', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const toggleLog = useMutation({
    mutationFn: ({ habitId, logDate }: { habitId: string; logDate: string }) =>
      dataClient.toggleHabitLog(userId, habitId, logDate),
    onSuccess: invalidateAll,
  });

  const archiveHabit = useMutation({
    mutationFn: ({ id, isArchived }: { id: string; isArchived: boolean }) =>
      dataClient.updateHabit(userId, id, { isArchived }),
    onSuccess: async (_, vars) => {
      await invalidateAll();
      notify({
        title: vars.isArchived ? 'Habit archived' : 'Habit restored',
        tone: 'info',
      });
    },
  });

  const deleteHabit = useMutation({
    mutationFn: (id: string) => dataClient.deleteHabit(userId, id),
    onSuccess: async () => {
      await invalidateAll();
      notify({ title: 'Habit deleted', tone: 'info' });
      setDeletingHabit(null);
    },
  });

  const areaMap = new Map(lifeAreas.map((a) => [a.id, a.name]));
  const activeAreas = lifeAreas.filter((a) => a.isActive);
  const archivedCount = habits.filter((h) => h.isArchived).length;

  const visibleHabits = habits.filter(
    (h) =>
      (showArchived ? h.isArchived : !h.isArchived) &&
      (areaFilter === 'all' || h.lifeAreaId === areaFilter),
  );

  const logSet = new Set(habitLogs.filter((l) => l.completed).map((l) => `${l.habitId}:${l.logDate}`));
  const weekDays = getWeekDays(getWeekStartIso(selectedDateIso));

  const activeHabits = habits.filter((h) => !h.isArchived);
  const completedTodayCount = activeHabits.filter((h) => logSet.has(`${h.id}:${selectedDateIso}`)).length;
  const avgWeeklyRate =
    activeHabits.length > 0
      ? Math.round(
          activeHabits.reduce(
            (sum, h) =>
              sum +
              calculateHabitStats(h, habitLogs, selectedDateIso, planningPeriod.year, planningPeriod.month)
                .weeklyRate,
            0,
          ) / activeHabits.length,
        )
      : 0;

  const daysInMonth = new Date(planningPeriod.year, planningPeriod.month, 0).getDate();
  const isLoading = loadingHabits || loadingLogs;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Habits</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track daily routines, streaks, and consistency across {formatPlanningPeriod(planningPeriod)}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {archivedCount > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setShowArchived((prev) => !prev)}>
              {showArchived ? 'Active Habits' : `Archived (${archivedCount})`}
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              setEditingHabit(null);
              setModalOpen(true);
            }}
            disabled={activeAreas.length === 0}
          >
            <Plus className="h-4 w-4" />
            New Habit
          </Button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-ink-secondary">Active Habits</p>
          <p className="mt-1 text-xl font-semibold text-ink">{activeHabits.length}</p>
        </Card>
        <Card>
          <p className="text-xs text-ink-secondary">Check-ins for {selectedDateIso}</p>
          <p className="mt-1 text-xl font-semibold text-ink">
            {completedTodayCount} / {activeHabits.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-ink-secondary">7-Day Consistency</p>
          <div className="mt-2">
            <ProgressBar value={avgWeeklyRate} showValue />
          </div>
        </Card>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setView('weekly')}
            className={`rounded-control px-3 py-1.5 text-xs font-medium ${
              view === 'weekly' ? 'bg-ink text-canvas' : 'text-ink-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            Weekly Check-In
          </button>
          <button
            type="button"
            onClick={() => setView('monthly')}
            className={`rounded-control px-3 py-1.5 text-xs font-medium ${
              view === 'monthly' ? 'bg-ink text-canvas' : 'text-ink-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            Monthly Consistency
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Check-in date"
            value={selectedDateIso}
            onChange={(e) => setSelectedDateIso(e.target.value)}
            className="h-8 rounded-control border border-line bg-canvas px-2 text-xs text-ink"
          />
          <Select
            aria-label="Filter habits by life area"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="h-8 text-xs w-40"
          >
            <option value="all">All Life Areas</option>
            {lifeAreas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : visibleHabits.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title={showArchived ? 'No archived habits' : 'No habits yet'}
          description={
            showArchived
              ? 'Archived habits preserve their history here.'
              : 'Create recurring habits to build steady daily and weekly consistency.'
          }
          action={
            !showArchived && activeAreas.length > 0 && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingHabit(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create Habit
              </Button>
            )
          }
        />
      ) : view === 'weekly' ? (
        <div className="space-y-3">
          {visibleHabits.map((habit) => {
            const stats = calculateHabitStats(
              habit,
              habitLogs,
              selectedDateIso,
              planningPeriod.year,
              planningPeriod.month,
            );
            const isDoneSelected = logSet.has(`${habit.id}:${selectedDateIso}`);

            return (
              <Card key={habit.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {!habit.isArchived && (
                      <button
                        type="button"
                        onClick={() => toggleLog.mutate({ habitId: habit.id, logDate: selectedDateIso })}
                        aria-label={`Toggle ${habit.title} for ${selectedDateIso}`}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          isDoneSelected ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                        }`}
                      >
                        {isDoneSelected && <Check className="h-3.5 w-3.5" />}
                      </button>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-sm font-semibold text-ink">{habit.title}</h2>
                        <Badge variant="default">{areaMap.get(habit.lifeAreaId) ?? 'Area'}</Badge>
                        <Badge variant="muted">{formatHabitFrequency(habit)}</Badge>
                      </div>
                      {habit.description && (
                        <p className="text-xs text-ink-secondary">{habit.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                    <div className="flex items-center gap-1 text-xs font-medium text-ink">
                      <Flame className="h-3.5 w-3.5" />
                      <span>{stats.currentStreak}d streak</span>
                      <span className="text-ink-secondary font-normal">(best {stats.bestStreak}d)</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHabit(habit);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${habit.title}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => archiveHabit.mutate({ id: habit.id, isArchived: !habit.isArchived })}
                        aria-label={habit.isArchived ? `Restore ${habit.title}` : `Archive ${habit.title}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        {habit.isArchived ? (
                          <ArchiveRestore className="h-3.5 w-3.5" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingHabit(habit)}
                        aria-label={`Delete ${habit.title}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 7-day interactive grid */}
                <div className="grid grid-cols-7 gap-1.5 pt-2 border-t border-line">
                  {weekDays.map((day) => {
                    const done = logSet.has(`${habit.id}:${day.iso}`);
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        disabled={habit.isArchived}
                        onClick={() => toggleLog.mutate({ habitId: habit.id, logDate: day.iso })}
                        aria-label={`${habit.title} ${day.iso}`}
                        className={`rounded-control border py-1.5 px-1 text-center transition-colors ${
                          done
                            ? 'border-ink bg-ink text-canvas'
                            : 'border-line bg-subtle/50 text-ink-secondary hover:border-ink/40'
                        }`}
                      >
                        <span className="block text-[10px] uppercase">{day.dayName}</span>
                        <span className="block text-xs font-medium">{day.dayNumber}</span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleHabits.map((habit) => {
            const stats = calculateHabitStats(
              habit,
              habitLogs,
              selectedDateIso,
              planningPeriod.year,
              planningPeriod.month,
            );
            return (
              <Card key={habit.id} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">{habit.title}</h2>
                    <p className="text-xs text-ink-secondary">
                      {stats.monthlyCompletions} completions in {formatPlanningPeriod(planningPeriod)} ·{' '}
                      {stats.monthlyRate}% consistency
                    </p>
                  </div>
                  <Badge variant="default">Streak: {stats.currentStreak}d</Badge>
                </div>

                <div className="flex flex-wrap gap-1">
                  {Array.from({ length: daysInMonth }, (_, idx) => {
                    const day = idx + 1;
                    const dayIso = `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const done = logSet.has(`${habit.id}:${dayIso}`);
                    return (
                      <button
                        key={dayIso}
                        type="button"
                        disabled={habit.isArchived}
                        onClick={() => toggleLog.mutate({ habitId: habit.id, logDate: dayIso })}
                        title={dayIso}
                        className={`h-7 w-7 rounded text-[11px] font-medium border transition-colors ${
                          done
                            ? 'border-ink bg-ink text-canvas'
                            : 'border-line bg-canvas text-ink-secondary hover:border-ink/40'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <HabitModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingHabit={editingHabit}
        lifeAreas={lifeAreas}
      />

      <ConfirmDialog
        open={Boolean(deletingHabit)}
        onClose={() => setDeletingHabit(null)}
        onConfirm={() => deletingHabit && deleteHabit.mutate(deletingHabit.id)}
        title={`Delete habit "${deletingHabit?.title ?? ''}"?`}
        description="All completion logs and streak history for this habit will be permanently removed."
        confirmLabel="Delete"
        loading={deleteHabit.isPending}
      />
    </div>
  );
}
