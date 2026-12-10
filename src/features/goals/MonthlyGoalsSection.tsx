import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { TaskModal } from '@/features/planner/TaskModal';
import { formatPlanningPeriod } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { AnnualGoal, GoalStatus, LifeArea, MonthlyGoal, PlanningPeriod, Priority } from '@/types/domain';
import { GOAL_STATUS_OPTIONS, PRIORITY_OPTIONS, formatGoalStatus, formatPriority } from './goalHelpers';

const monthlyGoalSchema = z.object({
  title: z.string().min(2, 'Objective title must be at least 2 characters.'),
  lifeAreaId: z.string().min(1, 'Select a life area.'),
  annualGoalId: z.string().nullable(),
  year: z.coerce.number().int().min(2020).max(2040),
  month: z.coerce.number().int().min(1).max(12),
  description: z.string().max(400),
  deadline: z.string().nullable(),
  priority: z.enum(['high', 'medium', 'low']),
  status: z.enum(['not_started', 'in_progress', 'completed', 'paused', 'cancelled']),
});

const MONTH_OPTIONS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface MonthlyGoalsSectionProps {
  planningPeriod: PlanningPeriod;
  lifeAreas: LifeArea[];
  annualGoals: AnnualGoal[];
  monthlyGoals: MonthlyGoal[];
  reviewUnfinishedMode?: boolean;
  preselectedAnnualGoal: AnnualGoal | null;
  onClearPreselectedAnnualGoal: () => void;
}

/**
 * Manages Monthly Objectives for the active planning period plus reviewing/carrying forward unfinished objectives.
 */
export function MonthlyGoalsSection({
  planningPeriod,
  lifeAreas,
  annualGoals,
  monthlyGoals,
  reviewUnfinishedMode = false,
  preselectedAnnualGoal,
  onClearPreselectedAnnualGoal,
}: MonthlyGoalsSectionProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [lifeAreaFilter, setLifeAreaFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<MonthlyGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<MonthlyGoal | null>(null);
  const [taskModalGoalId, setTaskModalGoalId] = useState<string | null>(null);

  const { data: summary } = useQuery({
    queryKey: ['dashboardSummary', userId],
    queryFn: () => dataClient.getDashboardSummary(userId),
  });

  const [title, setTitle] = useState('');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [annualGoalId, setAnnualGoalId] = useState('');
  const [goalYear, setGoalYear] = useState(String(planningPeriod.year));
  const [goalMonth, setGoalMonth] = useState(String(planningPeriod.month));
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<GoalStatus>('not_started');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const activeAreas = lifeAreas.filter((a) => a.isActive);
  const areaMap = new Map(lifeAreas.map((a) => [a.id, a.name]));
  const annualMap = new Map(annualGoals.map((g) => [g.id, g]));

  useEffect(() => {
    if (preselectedAnnualGoal) {
      setEditingGoal(null);
      setTitle('');
      setLifeAreaId(preselectedAnnualGoal.lifeAreaId);
      setAnnualGoalId(preselectedAnnualGoal.id);
      setGoalYear(String(planningPeriod.year));
      setGoalMonth(String(planningPeriod.month));
      setDescription('');
      setDeadline('');
      setPriority(preselectedAnnualGoal.priority);
      setStatus('not_started');
      setErrors({});
      setModalOpen(true);
      onClearPreselectedAnnualGoal();
    }
  }, [preselectedAnnualGoal, planningPeriod.year, planningPeriod.month, onClearPreselectedAnnualGoal]);

  const invalidateGoals = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['monthlyGoals', userId] }),
      queryClient.invalidateQueries({ queryKey: ['annualGoals', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const createGoal = useMutation({
    mutationFn: (input: z.infer<typeof monthlyGoalSchema>) => dataClient.createMonthlyGoal(userId, input),
    onSuccess: async () => {
      await invalidateGoals();
      notify({ title: 'Monthly objective added', tone: 'success' });
      closeModal();
    },
    onError: (err) => notify({ title: 'Failed to add objective', description: err.message, tone: 'error' }),
  });

  const updateGoal = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<z.infer<typeof monthlyGoalSchema>> }) =>
      dataClient.updateMonthlyGoal(userId, id, input),
    onSuccess: async () => {
      await invalidateGoals();
      notify({ title: 'Monthly objective updated', tone: 'success' });
      closeModal();
    },
    onError: (err) => notify({ title: 'Failed to update objective', description: err.message, tone: 'error' }),
  });

  const deleteGoal = useMutation({
    mutationFn: (id: string) => dataClient.deleteMonthlyGoal(userId, id),
    onSuccess: async () => {
      await invalidateGoals();
      notify({ title: 'Monthly objective deleted', tone: 'info' });
      setDeletingGoal(null);
    },
    onError: (err) => notify({ title: 'Failed to delete objective', description: err.message, tone: 'error' }),
  });

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setLifeAreaId(activeAreas[0]?.id ?? '');
    setAnnualGoalId('');
    setGoalYear(String(planningPeriod.year));
    setGoalMonth(String(planningPeriod.month));
    setDescription('');
    setDeadline('');
    setPriority('medium');
    setStatus('not_started');
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (goal: MonthlyGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setLifeAreaId(goal.lifeAreaId);
    setAnnualGoalId(goal.annualGoalId ?? '');
    setGoalYear(String(goal.year));
    setGoalMonth(String(goal.month));
    setDescription(goal.description);
    setDeadline(goal.deadline ?? '');
    setPriority(goal.priority);
    setStatus(goal.status);
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingGoal(null);
    setErrors({});
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = monthlyGoalSchema.safeParse({
      title,
      lifeAreaId,
      annualGoalId: annualGoalId || null,
      year: goalYear,
      month: goalMonth,
      description,
      deadline: deadline.trim() ? deadline : null,
      priority,
      status,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }

    if (editingGoal) {
      updateGoal.mutate({ id: editingGoal.id, input: parsed.data });
    } else {
      createGoal.mutate(parsed.data);
    }
  };

  const visibleGoals = monthlyGoals.filter((goal) => {
    if (lifeAreaFilter !== 'all' && goal.lifeAreaId !== lifeAreaFilter) return false;
    if (reviewUnfinishedMode) {
      const isUnfinished = goal.status === 'not_started' || goal.status === 'in_progress' || goal.status === 'paused';
      const isPriorOrCurrent =
        goal.year < planningPeriod.year ||
        (goal.year === planningPeriod.year && goal.month <= planningPeriod.month);
      return isUnfinished && isPriorOrCurrent;
    }
    return goal.year === planningPeriod.year && goal.month === planningPeriod.month;
  });

  const periodLabel = formatPlanningPeriod(planningPeriod);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter monthly objectives by life area"
            value={lifeAreaFilter}
            onChange={(e) => setLifeAreaFilter(e.target.value)}
            className="w-44 h-8 text-xs"
          >
            <option value="all">All Life Areas</option>
            {lifeAreas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>

          <span className="text-xs text-ink-secondary">
            {reviewUnfinishedMode
              ? `Unfinished objectives up through ${periodLabel}`
              : `Showing ${periodLabel}`}
          </span>
        </div>

        {!reviewUnfinishedMode && (
          <Button size="sm" onClick={openCreateModal} disabled={activeAreas.length === 0}>
            <Plus className="h-4 w-4" />
            New Monthly Objective
          </Button>
        )}
      </div>

      {activeAreas.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Add a Life Area first"
          description="Monthly objectives belong to a Life Area. Create one first or apply the Starter Template in Settings."
        />
      ) : visibleGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={
            reviewUnfinishedMode
              ? 'No unfinished objectives to review'
              : `No monthly objectives for ${periodLabel}`
          }
          description={
            reviewUnfinishedMode
              ? 'Any incomplete objectives from earlier months or the current month will appear here so nothing is lost.'
              : 'Select an annual goal to break down, or create an independent objective for this month.'
          }
          action={
            !reviewUnfinishedMode && (
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Add {periodLabel} Objective
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleGoals.map((goal) => {
            const parentAnnual = goal.annualGoalId ? annualMap.get(goal.annualGoalId) : null;
            const isDifferentPeriod =
              goal.year !== planningPeriod.year || goal.month !== planningPeriod.month;

            return (
              <Card key={goal.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default">{areaMap.get(goal.lifeAreaId) ?? 'Life Area'}</Badge>
                      <Badge variant={goal.priority === 'high' ? 'solid' : 'muted'}>
                        {formatPriority(goal.priority)}
                      </Badge>
                      {reviewUnfinishedMode && (
                        <Badge variant="muted">
                          {formatPlanningPeriod({ year: goal.year, month: goal.month })}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit ${goal.title}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingGoal(goal)}
                        aria-label={`Delete ${goal.title}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-ink">{goal.title}</h3>
                  {goal.description && (
                    <p className="text-xs text-ink-secondary leading-relaxed">{goal.description}</p>
                  )}

                  {parentAnnual && (
                    <p className="text-xs text-ink-secondary">
                      Annual Goal: <span className="font-medium text-ink">{parentAnnual.title}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                    <Calendar className="h-3.5 w-3.5" />
                    {goal.deadline ? `Due ${goal.deadline}` : 'No deadline'}
                  </span>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setTaskModalGoalId(goal.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Task
                    </Button>

                    {reviewUnfinishedMode && isDifferentPeriod && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          updateGoal.mutate({
                            id: goal.id,
                            input: { year: planningPeriod.year, month: planningPeriod.month },
                          })
                        }
                      >
                        Move to {periodLabel}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    )}

                    <Select
                      aria-label={`Status for ${goal.title}`}
                      value={goal.status}
                      onChange={(e) =>
                        updateGoal.mutate({ id: goal.id, input: { status: e.target.value as GoalStatus } })
                      }
                      className="h-8 text-xs w-32"
                    >
                      {GOAL_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingGoal ? 'Edit Monthly Objective' : 'New Monthly Objective'}
        description="Break down an annual goal into a concrete monthly target, or create an independent objective."
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="monthly-goal-form"
              loading={createGoal.isPending || updateGoal.isPending}
            >
              {editingGoal ? 'Save Changes' : 'Create Objective'}
            </Button>
          </>
        }
      >
        <form id="monthly-goal-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Objective title"
            placeholder="e.g. Complete brand strategy and research"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            required
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Life area"
              value={lifeAreaId}
              onChange={(e) => setLifeAreaId(e.target.value)}
              error={errors.lifeAreaId}
              required
            >
              {activeAreas.map((area) => (
                <option key={area.id} value={area.id}>
                  {area.name}
                </option>
              ))}
            </Select>

            <Select
              label="Parent annual goal (optional)"
              value={annualGoalId}
              onChange={(e) => {
                const nextId = e.target.value;
                setAnnualGoalId(nextId);
                const parent = annualMap.get(nextId);
                if (parent) setLifeAreaId(parent.lifeAreaId);
              }}
            >
              <option value="">None (Standalone)</option>
              {annualGoals.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.year}: {ag.title}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Month"
              value={goalMonth}
              onChange={(e) => setGoalMonth(e.target.value)}
            >
              {MONTH_OPTIONS.map((label, idx) => (
                <option key={label} value={idx + 1}>
                  {label}
                </option>
              ))}
            </Select>
            <Input
              label="Year"
              type="number"
              min={2020}
              max={2040}
              value={goalYear}
              onChange={(e) => setGoalYear(e.target.value)}
              error={errors.year}
            />
          </div>

          <Textarea
            label="Description"
            placeholder="Key deliverables or notes for this month"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as GoalStatus)}
            >
              {GOAL_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} ({formatGoalStatus(opt.value)})
                </option>
              ))}
            </Select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={() => deletingGoal && deleteGoal.mutate(deletingGoal.id)}
        title={`Delete "${deletingGoal?.title ?? ''}"?`}
        description="This monthly objective will be permanently removed."
        confirmLabel="Delete"
        loading={deleteGoal.isPending}
      />

      <TaskModal
        open={Boolean(taskModalGoalId)}
        onClose={() => setTaskModalGoalId(null)}
        editingTask={null}
        defaultMonthlyGoalId={taskModalGoalId}
        lifeAreas={lifeAreas}
        projects={summary?.projects ?? []}
        annualGoals={annualGoals}
        monthlyGoals={monthlyGoals}
      />
    </div>
  );
}
