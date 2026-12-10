import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Select } from '@/components/ui';
import {
  addDaysToIso,
  formatShortDate,
  formatTimeLabel,
  getMonthCalendarCells,
  getWeekDays,
} from '@/lib/dates';
import type {
  AnnualGoal,
  CalendarEvent,
  LifeArea,
  PlanningPeriod,
  Project,
  Task,
  TaskStatus,
} from '@/types/domain';
import {
  TASK_STATUS_OPTIONS,
  formatEventType,
  formatTaskStatus,
  getEventDateIso,
} from './plannerHelpers';

interface SharedViewProps {
  tasks: Task[];
  events: CalendarEvent[];
  lifeAreas: LifeArea[];
  projects: Project[];
  annualGoals: AnnualGoal[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (task: Task) => void;
  onChangeTaskStatus: (taskId: string, status: TaskStatus) => void;
  onNewTaskForDate: (dateIso: string) => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (event: CalendarEvent) => void;
  onNewEventForDate: (dateIso: string) => void;
}

function useLookupMaps(lifeAreas: LifeArea[], projects: Project[], annualGoals: AnnualGoal[]) {
  return {
    areaMap: new Map(lifeAreas.map((a) => [a.id, a.name])),
    projectMap: new Map(projects.map((p) => [p.id, p.name])),
    goalMap: new Map(annualGoals.map((g) => [g.id, g.title])),
  };
}

/**
 * 1. List View — Clean aligned task list with inline status toggle and associations.
 */
export function PlannerListView({
  tasks,
  lifeAreas,
  projects,
  annualGoals,
  onEditTask,
  onDeleteTask,
  onChangeTaskStatus,
  onNewTaskForDate,
}: SharedViewProps) {
  const { areaMap, projectMap, goalMap } = useLookupMaps(lifeAreas, projects, annualGoals);

  if (tasks.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title="No tasks match your filters"
        description="Create a task linked to a goal or project, or add an independent daily activity."
        action={
          <Button size="sm" onClick={() => onNewTaskForDate('')}>
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        }
      />
    );
  }

  return (
    <Card className="p-0 overflow-hidden">
      <ul className="divide-y divide-line">
        {tasks.map((task) => {
          const isCompleted = task.status === 'completed';
          return (
            <li
              key={task.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-subtle/40 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    onChangeTaskStatus(task.id, isCompleted ? 'not_started' : 'completed')
                  }
                  aria-label={isCompleted ? `Mark ${task.title} incomplete` : `Complete ${task.title}`}
                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    isCompleted ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                  }`}
                >
                  {isCompleted && <Check className="h-3 w-3" />}
                </button>

                <div className="min-w-0 space-y-1">
                  <p
                    className={`text-sm font-medium ${
                      isCompleted || task.status === 'cancelled'
                        ? 'line-through text-ink-secondary'
                        : 'text-ink'
                    }`}
                  >
                    {task.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="default">{areaMap.get(task.lifeAreaId) ?? 'Life Area'}</Badge>
                    {task.projectId && projectMap.get(task.projectId) && (
                      <Badge variant="muted">{projectMap.get(task.projectId)}</Badge>
                    )}
                    {task.annualGoalId && goalMap.get(task.annualGoalId) && (
                      <Badge variant="muted">Goal: {goalMap.get(task.annualGoalId)}</Badge>
                    )}
                    <Badge variant={task.priority === 'high' ? 'solid' : 'muted'} className="capitalize">
                      {task.priority}
                    </Badge>
                    {task.dueDate && (
                      <span className="text-xs text-ink-secondary">
                        Due {formatShortDate(task.dueDate)}
                      </span>
                    )}
                    {task.estimatedMinutes && (
                      <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                        <Clock className="h-3 w-3" />
                        {task.estimatedMinutes}m
                      </span>
                    )}
                    {task.carryForwardCount > 0 && (
                      <Badge variant="muted">Carried ×{task.carryForwardCount}</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <Select
                  aria-label={`Status for ${task.title}`}
                  value={task.status}
                  onChange={(e) => onChangeTaskStatus(task.id, e.target.value as TaskStatus)}
                  className="h-8 text-xs w-32"
                >
                  {TASK_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
                <button
                  type="button"
                  onClick={() => onEditTask(task)}
                  aria-label={`Edit ${task.title}`}
                  className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task)}
                  aria-label={`Delete ${task.title}`}
                  className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/**
 * 2. Kanban Board View — Four monochromatic columns by task status.
 */
export function PlannerKanbanView({
  tasks,
  lifeAreas,
  projects,
  annualGoals,
  onEditTask,
  onChangeTaskStatus,
}: SharedViewProps) {
  const { areaMap, projectMap } = useLookupMaps(lifeAreas, projects, annualGoals);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUS_OPTIONS.map((col) => {
        const colTasks = tasks.filter((t) => t.status === col.value);
        return (
          <div key={col.value} className="rounded-card border border-line bg-subtle/60 p-3 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink">{col.label}</h2>
              <Badge variant="muted">{colTasks.length}</Badge>
            </div>

            {colTasks.length === 0 ? (
              <p className="rounded-control border border-dashed border-line bg-canvas p-4 text-center text-xs text-ink-secondary">
                No {col.label.toLowerCase()} tasks
              </p>
            ) : (
              <div className="space-y-2.5">
                {colTasks.map((task) => (
                  <Card key={task.id} className="p-3 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-ink leading-snug">{task.title}</p>
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                        className="p-1 rounded text-ink-secondary hover:text-ink shrink-0"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge variant="default">{areaMap.get(task.lifeAreaId) ?? 'Area'}</Badge>
                      {task.projectId && projectMap.get(task.projectId) && (
                        <Badge variant="muted">{projectMap.get(task.projectId)}</Badge>
                      )}
                      <Badge variant={task.priority === 'high' ? 'solid' : 'muted'} className="capitalize">
                        {task.priority}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                      <span className="text-[11px] text-ink-secondary">
                        {task.dueDate ? formatShortDate(task.dueDate) : 'No due date'}
                      </span>
                      <Select
                        aria-label={`Move ${task.title}`}
                        value={task.status}
                        onChange={(e) => onChangeTaskStatus(task.id, e.target.value as TaskStatus)}
                        className="h-7 text-[11px] w-28"
                      >
                        {TASK_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * 3. Daily View — Dedicated workspace for a single day's tasks and scheduled events.
 */
export function PlannerDailyView({
  selectedDateIso,
  onSelectDateIso,
  tasks,
  events,
  lifeAreas,
  projects,
  annualGoals,
  onEditTask,
  onDeleteTask,
  onChangeTaskStatus,
  onNewTaskForDate,
  onEditEvent,
  onDeleteEvent,
  onNewEventForDate,
}: SharedViewProps & {
  selectedDateIso: string;
  onSelectDateIso: (iso: string) => void;
}) {
  const { areaMap } = useLookupMaps(lifeAreas, projects, annualGoals);
  const dayTasks = tasks.filter((t) => t.dueDate === selectedDateIso);
  const dayEvents = events.filter((e) => getEventDateIso(e.startAt) === selectedDateIso);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-subtle p-3">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSelectDateIso(addDaysToIso(selectedDateIso, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-ink px-2">{formatShortDate(selectedDateIso)}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onSelectDateIso(addDaysToIso(selectedDateIso, 1))}
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onNewEventForDate(selectedDateIso)}>
            <Plus className="h-3.5 w-3.5" />
            Schedule Event
          </Button>
          <Button size="sm" onClick={() => onNewTaskForDate(selectedDateIso)}>
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Tasks for {formatShortDate(selectedDateIso)}</h2>
            <Badge variant="muted">{dayTasks.length}</Badge>
          </div>
          {dayTasks.length === 0 ? (
            <p className="text-xs text-ink-secondary py-4">No tasks scheduled for this day.</p>
          ) : (
            <ul className="divide-y divide-line">
              {dayTasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTaskStatus(task.id, done ? 'not_started' : 'completed')
                        }
                        aria-label={`Toggle ${task.title}`}
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0">
                        <p className={`text-sm truncate ${done ? 'line-through text-ink-secondary' : 'text-ink'}`}>
                          {task.title}
                        </p>
                        <p className="text-[11px] text-ink-secondary">
                          {areaMap.get(task.lifeAreaId)} · {formatTaskStatus(task.status)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        aria-label={`Edit ${task.title}`}
                        className="p-1 text-ink-secondary hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task)}
                        aria-label={`Delete ${task.title}`}
                        className="p-1 text-ink-secondary hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Scheduled Activities & Events</h2>
            <Badge variant="muted">{dayEvents.length}</Badge>
          </div>
          {dayEvents.length === 0 ? (
            <p className="text-xs text-ink-secondary py-4">No events scheduled for this day.</p>
          ) : (
            <ul className="divide-y divide-line">
              {dayEvents.map((evt) => (
                <li key={evt.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{evt.title}</p>
                    <p className="text-xs text-ink-secondary">
                      {formatEventType(evt.eventType)} ·{' '}
                      {evt.isAllDay ? 'All day' : formatTimeLabel(evt.startAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditEvent(evt)}
                      aria-label={`Edit ${evt.title}`}
                      className="p-1 text-ink-secondary hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(evt)}
                      aria-label={`Delete ${evt.title}`}
                      className="p-1 text-ink-secondary hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

/**
 * 4. Weekly View — 7-day Monday-to-Sunday planning grid.
 */
export function PlannerWeeklyView({
  weekStartIso,
  onChangeWeekStartIso,
  tasks,
  events,
  onEditTask,
  onChangeTaskStatus,
  onNewTaskForDate,
  onEditEvent,
}: SharedViewProps & {
  weekStartIso: string;
  onChangeWeekStartIso: (iso: string) => void;
}) {
  const days = getWeekDays(weekStartIso);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-card border border-line bg-subtle p-3">
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onChangeWeekStartIso(addDaysToIso(weekStartIso, -7))}
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-ink px-2">
            Week of {formatShortDate(weekStartIso)}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onChangeWeekStartIso(addDaysToIso(weekStartIso, 7))}
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-7">
        {days.map((day) => {
          const dayTasks = tasks.filter((t) => t.dueDate === day.iso);
          const dayEvents = events.filter((e) => getEventDateIso(e.startAt) === day.iso);
          return (
            <Card key={day.iso} className="p-3 flex flex-col justify-between gap-3 min-h-[180px]">
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-ink-secondary">{day.dayName}</p>
                    <p className="text-sm font-semibold text-ink">{day.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNewTaskForDate(day.iso)}
                    aria-label={`Add task for ${day.iso}`}
                    className="p-1 rounded text-ink-secondary hover:bg-subtle hover:text-ink"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {dayEvents.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => onEditEvent(evt)}
                      className="w-full text-left rounded border border-line bg-subtle px-2 py-1 text-[11px] text-ink hover:border-ink/40 truncate"
                    >
                      {evt.isAllDay ? 'All day' : formatTimeLabel(evt.startAt)} · {evt.title}
                    </button>
                  ))}

                  {dayTasks.map((task) => {
                    const done = task.status === 'completed';
                    return (
                      <div
                        key={task.id}
                        className="flex items-start gap-1.5 rounded border border-line bg-canvas px-2 py-1 text-[11px]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTaskStatus(task.id, done ? 'not_started' : 'completed')
                          }
                          aria-label={`Complete ${task.title}`}
                          className={`mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border ${
                            done ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                          }`}
                        >
                          {done && <Check className="h-2.5 w-2.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={`text-left leading-snug truncate ${
                            done ? 'line-through text-ink-secondary' : 'text-ink'
                          }`}
                        >
                          {task.title}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/**
 * 5. Monthly Calendar View — Central monthly grid showing tasks & scheduled events.
 */
export function PlannerCalendarView({
  planningPeriod,
  tasks,
  events,
  onEditTask,
  onEditEvent,
  onSelectDateAndOpenDaily,
}: SharedViewProps & {
  planningPeriod: PlanningPeriod;
  onSelectDateAndOpenDaily: (iso: string) => void;
}) {
  const cells = getMonthCalendarCells(planningPeriod.year, planningPeriod.month);
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <Card className="p-0 overflow-hidden">
      <div className="grid grid-cols-7 border-b border-line bg-subtle">
        {weekdays.map((day) => (
          <div key={day} className="px-2 py-2 text-center text-[11px] font-medium text-ink-secondary">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-line">
        {cells.map((cell) => {
          const cellTasks = tasks.filter((t) => t.dueDate === cell.iso);
          const cellEvents = events.filter((e) => getEventDateIso(e.startAt) === cell.iso);
          return (
            <div
              key={cell.iso}
              className={`min-h-[96px] p-1.5 sm:p-2 space-y-1 ${
                cell.inCurrentMonth ? 'bg-canvas' : 'bg-subtle/50 text-ink-secondary'
              }`}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onSelectDateAndOpenDaily(cell.iso)}
                  className={`text-xs font-medium px-1.5 py-0.5 rounded hover:bg-subtle ${
                    cell.inCurrentMonth ? 'text-ink' : 'text-ink-muted'
                  }`}
                >
                  {cell.dayNumber}
                </button>
              </div>

              <div className="space-y-1">
                {cellEvents.slice(0, 2).map((evt) => (
                  <button
                    key={evt.id}
                    type="button"
                    onClick={() => onEditEvent(evt)}
                    className="block w-full text-left truncate rounded bg-subtle border border-line px-1.5 py-0.5 text-[10px] text-ink"
                  >
                    {evt.title}
                  </button>
                ))}
                {cellTasks.slice(0, 2).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onEditTask(task)}
                    className={`block w-full text-left truncate rounded px-1.5 py-0.5 text-[10px] border border-line ${
                      task.status === 'completed'
                        ? 'bg-subtle text-ink-secondary line-through'
                        : 'bg-ink text-canvas'
                    }`}
                  >
                    {task.title}
                  </button>
                ))}
                {cellEvents.length + cellTasks.length > 4 && (
                  <button
                    type="button"
                    onClick={() => onSelectDateAndOpenDaily(cell.iso)}
                    className="text-[10px] text-ink-secondary hover:text-ink px-1"
                  >
                    +{cellEvents.length + cellTasks.length - 4} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
