import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, Plus } from 'lucide-react';
import { Button, Card, ConfirmDialog, Select, Skeleton, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { formatPlanningPeriod, getWeekStartIso, isCurrentRealPeriod, toIsoDateString } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { CalendarEvent, Task, TaskStatus } from '@/types/domain';
import { CarryForwardDrawer } from './CarryForwardDrawer';
import { EventModal } from './EventModal';
import {
  PlannerCalendarView,
  PlannerDailyView,
  PlannerKanbanView,
  PlannerListView,
  PlannerWeeklyView,
} from './PlannerViews';
import { TaskModal } from './TaskModal';
import {
  TASK_PRIORITY_OPTIONS,
  TASK_STATUS_OPTIONS,
  getCarryForwardCutoffIso,
  isTaskUnfinishedPast,
} from './plannerHelpers';

type PlannerViewMode = 'list' | 'kanban' | 'daily' | 'weekly' | 'calendar';

/**
 * Central Planner & Task Management workspace supporting 5 views, standalone/goal tasks,
 * calendar events, and non-destructive Carry-Forward for incomplete tasks.
 */
export function PlannerPage() {
  const { session } = useAuth();
  const { actualToday, planningPeriod } = usePlanning();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const defaultDayForPeriod = isCurrentRealPeriod(planningPeriod, actualToday)
    ? toIsoDateString(actualToday)
    : `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;

  const [viewMode, setViewMode] = useState<PlannerViewMode>('list');
  const [selectedDateIso, setSelectedDateIso] = useState(defaultDayForPeriod);
  const [weekStartIso, setWeekStartIso] = useState(() => getWeekStartIso(defaultDayForPeriod));

  const [lifeAreaFilter, setLifeAreaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultTaskDueDate, setDefaultTaskDueDate] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [defaultEventDateIso, setDefaultEventDateIso] = useState(defaultDayForPeriod);
  const [deletingEvent, setDeletingEvent] = useState<CalendarEvent | null>(null);

  const [carryDrawerOpen, setCarryDrawerOpen] = useState(false);

  useEffect(() => {
    const nextDefault = isCurrentRealPeriod(planningPeriod, actualToday)
      ? toIsoDateString(actualToday)
      : `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;
    setSelectedDateIso(nextDefault);
    setWeekStartIso(getWeekStartIso(nextDefault));
  }, [planningPeriod.year, planningPeriod.month, actualToday]);

  const { data: lifeAreas = [], isLoading: loadingAreas } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });
  const { data: summary } = useQuery({
    queryKey: ['dashboardSummary', userId],
    queryFn: () => dataClient.getDashboardSummary(userId),
  });
  const { data: tasks = [], isLoading: loadingTasks } = useQuery({
    queryKey: ['tasks', userId],
    queryFn: () => dataClient.listTasks(userId),
  });
  const { data: events = [], isLoading: loadingEvents } = useQuery({
    queryKey: ['calendarEvents', userId],
    queryFn: () => dataClient.listCalendarEvents(userId),
  });
  const { data: annualGoals = [] } = useQuery({
    queryKey: ['annualGoals', userId],
    queryFn: () => dataClient.listAnnualGoals(userId),
  });
  const { data: monthlyGoals = [] } = useQuery({
    queryKey: ['monthlyGoals', userId],
    queryFn: () => dataClient.listMonthlyGoals(userId),
  });

  const projects = summary?.projects ?? [];

  const invalidatePlanner = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
      queryClient.invalidateQueries({ queryKey: ['calendarEvents', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const changeTaskStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      dataClient.updateTask(userId, id, { status }),
    onSuccess: invalidatePlanner,
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (id: string) => dataClient.deleteTask(userId, id),
    onSuccess: async () => {
      await invalidatePlanner();
      notify({ title: 'Task deleted', tone: 'info' });
      setDeletingTask(null);
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: (id: string) => dataClient.deleteCalendarEvent(userId, id),
    onSuccess: async () => {
      await invalidatePlanner();
      notify({ title: 'Event deleted', tone: 'info' });
      setDeletingEvent(null);
    },
  });

  const cutoffIso = getCarryForwardCutoffIso(planningPeriod, actualToday);
  const unfinishedPastTasks = tasks.filter((t) => isTaskUnfinishedPast(t, cutoffIso));

  const filteredTasks = tasks.filter(
    (t) =>
      (lifeAreaFilter === 'all' || t.lifeAreaId === lifeAreaFilter) &&
      (statusFilter === 'all' || t.status === statusFilter) &&
      (priorityFilter === 'all' || t.priority === priorityFilter),
  );

  const filteredEvents = events.filter(
    (e) => lifeAreaFilter === 'all' || e.lifeAreaId === lifeAreaFilter,
  );

  const openNewTask = (dueIso: string | null) => {
    setEditingTask(null);
    setDefaultTaskDueDate(dueIso || null);
    setTaskModalOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setDefaultTaskDueDate(null);
    setTaskModalOpen(true);
  };

  const openNewEvent = (dateIso: string) => {
    setEditingEvent(null);
    setDefaultEventDateIso(dateIso || defaultDayForPeriod);
    setEventModalOpen(true);
  };

  const openEditEvent = (evt: CalendarEvent) => {
    setEditingEvent(evt);
    setEventModalOpen(true);
  };

  const activeAreas = lifeAreas.filter((a) => a.isActive);
  const isLoading = loadingAreas || loadingTasks || loadingEvents;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Planner</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage daily, weekly, and {formatPlanningPeriod(planningPeriod)} tasks and scheduled activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => openNewEvent(selectedDateIso)}>
            <Calendar className="h-3.5 w-3.5" />
            Schedule Event
          </Button>
          <Button size="sm" onClick={() => openNewTask(defaultDayForPeriod)} disabled={activeAreas.length === 0}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Non-destructive Carry-Forward Banner */}
      {unfinishedPastTasks.length > 0 && (
        <Card subtle className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5">
          <div>
            <p className="text-xs font-semibold text-ink">
              {unfinishedPastTasks.length} unfinished {unfinishedPastTasks.length === 1 ? 'task' : 'tasks'} from
              earlier dates
            </p>
            <p className="text-xs text-ink-secondary">
              Incomplete tasks are preserved automatically. Reschedule them or mark as no longer relevant.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setCarryDrawerOpen(true)} className="shrink-0">
            Review & Carry Forward
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Card>
      )}

      {/* View Switcher & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'list', label: 'List' },
              { id: 'kanban', label: 'Kanban' },
              { id: 'daily', label: 'Daily' },
              { id: 'weekly', label: 'Weekly' },
              { id: 'calendar', label: 'Calendar' },
            ] as { id: PlannerViewMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`rounded-control px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                viewMode === tab.id
                  ? 'bg-ink text-canvas'
                  : 'text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter planner by life area"
            value={lifeAreaFilter}
            onChange={(e) => setLifeAreaFilter(e.target.value)}
            className="h-8 text-xs w-40"
          >
            <option value="all">All Life Areas</option>
            {lifeAreas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter planner by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 text-xs w-32"
          >
            <option value="all">All Statuses</option>
            {TASK_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter planner by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-8 text-xs w-32"
          >
            <option value="all">All Priorities</option>
            {TASK_PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Active View */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : viewMode === 'list' ? (
        <PlannerListView
          tasks={filteredTasks}
          events={filteredEvents}
          lifeAreas={lifeAreas}
          projects={projects}
          annualGoals={annualGoals}
          onEditTask={openEditTask}
          onDeleteTask={setDeletingTask}
          onChangeTaskStatus={(id, status) => changeTaskStatus.mutate({ id, status })}
          onNewTaskForDate={(iso) => openNewTask(iso || defaultDayForPeriod)}
          onEditEvent={openEditEvent}
          onDeleteEvent={setDeletingEvent}
          onNewEventForDate={openNewEvent}
        />
      ) : viewMode === 'kanban' ? (
        <PlannerKanbanView
          tasks={filteredTasks}
          events={filteredEvents}
          lifeAreas={lifeAreas}
          projects={projects}
          annualGoals={annualGoals}
          onEditTask={openEditTask}
          onDeleteTask={setDeletingTask}
          onChangeTaskStatus={(id, status) => changeTaskStatus.mutate({ id, status })}
          onNewTaskForDate={(iso) => openNewTask(iso || defaultDayForPeriod)}
          onEditEvent={openEditEvent}
          onDeleteEvent={setDeletingEvent}
          onNewEventForDate={openNewEvent}
        />
      ) : viewMode === 'daily' ? (
        <PlannerDailyView
          selectedDateIso={selectedDateIso}
          onSelectDateIso={setSelectedDateIso}
          tasks={filteredTasks}
          events={filteredEvents}
          lifeAreas={lifeAreas}
          projects={projects}
          annualGoals={annualGoals}
          onEditTask={openEditTask}
          onDeleteTask={setDeletingTask}
          onChangeTaskStatus={(id, status) => changeTaskStatus.mutate({ id, status })}
          onNewTaskForDate={openNewTask}
          onEditEvent={openEditEvent}
          onDeleteEvent={setDeletingEvent}
          onNewEventForDate={openNewEvent}
        />
      ) : viewMode === 'weekly' ? (
        <PlannerWeeklyView
          weekStartIso={weekStartIso}
          onChangeWeekStartIso={setWeekStartIso}
          tasks={filteredTasks}
          events={filteredEvents}
          lifeAreas={lifeAreas}
          projects={projects}
          annualGoals={annualGoals}
          onEditTask={openEditTask}
          onDeleteTask={setDeletingTask}
          onChangeTaskStatus={(id, status) => changeTaskStatus.mutate({ id, status })}
          onNewTaskForDate={openNewTask}
          onEditEvent={openEditEvent}
          onDeleteEvent={setDeletingEvent}
          onNewEventForDate={openNewEvent}
        />
      ) : (
        <PlannerCalendarView
          planningPeriod={planningPeriod}
          tasks={filteredTasks}
          events={filteredEvents}
          lifeAreas={lifeAreas}
          projects={projects}
          annualGoals={annualGoals}
          onEditTask={openEditTask}
          onDeleteTask={setDeletingTask}
          onChangeTaskStatus={(id, status) => changeTaskStatus.mutate({ id, status })}
          onNewTaskForDate={openNewTask}
          onEditEvent={openEditEvent}
          onDeleteEvent={setDeletingEvent}
          onNewEventForDate={openNewEvent}
          onSelectDateAndOpenDaily={(iso) => {
            setSelectedDateIso(iso);
            setViewMode('daily');
          }}
        />
      )}

      {/* Modals & Drawers */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        editingTask={editingTask}
        defaultDueDate={defaultTaskDueDate}
        lifeAreas={lifeAreas}
        projects={projects}
        annualGoals={annualGoals}
        monthlyGoals={monthlyGoals}
      />

      <EventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        editingEvent={editingEvent}
        defaultDateIso={defaultEventDateIso}
        lifeAreas={lifeAreas}
        projects={projects}
      />

      <CarryForwardDrawer
        open={carryDrawerOpen}
        onClose={() => setCarryDrawerOpen(false)}
        unfinishedTasks={unfinishedPastTasks}
        defaultTargetDate={defaultDayForPeriod}
        lifeAreas={lifeAreas}
        projects={projects}
        annualGoals={annualGoals}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => deletingTask && deleteTaskMutation.mutate(deletingTask.id)}
        title={`Delete task "${deletingTask?.title ?? ''}"?`}
        description="This task will be permanently removed."
        confirmLabel="Delete"
        loading={deleteTaskMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={() => deletingEvent && deleteEventMutation.mutate(deletingEvent.id)}
        title={`Delete event "${deletingEvent?.title ?? ''}"?`}
        description="This scheduled event will be permanently removed."
        confirmLabel="Delete"
        loading={deleteEventMutation.isPending}
      />
    </div>
  );
}
