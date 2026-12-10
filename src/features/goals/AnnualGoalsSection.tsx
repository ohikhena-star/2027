import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Check, ChevronDown, ChevronRight, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  ProgressBar,
  Select,
  Textarea,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { AnnualGoal, GoalStatus, LifeArea, Milestone, MonthlyGoal, Priority } from '@/types/domain';
import {
  GOAL_STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  calculateAnnualGoalProgress,
  formatGoalStatus,
  formatPriority,
} from './goalHelpers';

const annualGoalSchema = z.object({
  title: z.string().min(2, 'Goal title must be at least 2 characters.'),
  lifeAreaId: z.string().min(1, 'Select a life area.'),
  year: z.coerce.number().int().min(2020).max(2040),
  description: z.string().max(500),
  successCriteria: z.string().max(400),
  targetDate: z.string().nullable(),
  priority: z.enum(['high', 'medium', 'low']),
  status: z.enum(['not_started', 'in_progress', 'completed', 'paused', 'cancelled']),
});

interface AnnualGoalsSectionProps {
  year: number;
  lifeAreas: LifeArea[];
  annualGoals: AnnualGoal[];
  monthlyGoals: MonthlyGoal[];
  milestones: Milestone[];
  onAddMonthlyForAnnual: (annualGoal: AnnualGoal) => void;
}

/**
 * Manages Annual Goals, success criteria, status tracking, and nested milestones.
 */
export function AnnualGoalsSection({
  year,
  lifeAreas,
  annualGoals,
  monthlyGoals,
  milestones,
  onAddMonthlyForAnnual,
}: AnnualGoalsSectionProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [lifeAreaFilter, setLifeAreaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<AnnualGoal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<AnnualGoal | null>(null);

  const [title, setTitle] = useState('');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [goalYear, setGoalYear] = useState(String(year));
  const [description, setDescription] = useState('');
  const [successCriteria, setSuccessCriteria] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<GoalStatus>('not_started');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const activeAreas = lifeAreas.filter((a) => a.isActive);
  const areaMap = new Map(lifeAreas.map((a) => [a.id, a.name]));

  const invalidateGoals = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['annualGoals', userId] }),
      queryClient.invalidateQueries({ queryKey: ['monthlyGoals', userId] }),
      queryClient.invalidateQueries({ queryKey: ['milestones', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const createGoal = useMutation({
    mutationFn: (input: z.infer<typeof annualGoalSchema>) => dataClient.createAnnualGoal(userId, input),
    onSuccess: async (created) => {
      await invalidateGoals();
      setExpandedIds((prev) => ({ ...prev, [created.id]: true }));
      notify({ title: 'Annual goal created', tone: 'success' });
      closeModal();
    },
    onError: (err) => notify({ title: 'Failed to create goal', description: err.message, tone: 'error' }),
  });

  const updateGoal = useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<z.infer<typeof annualGoalSchema>> }) =>
      dataClient.updateAnnualGoal(userId, id, input),
    onSuccess: async () => {
      await invalidateGoals();
      notify({ title: 'Annual goal updated', tone: 'success' });
      closeModal();
    },
    onError: (err) => notify({ title: 'Failed to update goal', description: err.message, tone: 'error' }),
  });

  const deleteGoal = useMutation({
    mutationFn: (id: string) => dataClient.deleteAnnualGoal(userId, id),
    onSuccess: async () => {
      await invalidateGoals();
      notify({ title: 'Annual goal deleted', tone: 'info' });
      setDeletingGoal(null);
    },
    onError: (err) => notify({ title: 'Failed to delete goal', description: err.message, tone: 'error' }),
  });

  const addMilestone = useMutation({
    mutationFn: ({ annualGoalId, title: mTitle }: { annualGoalId: string; title: string }) =>
      dataClient.createMilestone(userId, { annualGoalId, title: mTitle, targetDate: null }),
    onSuccess: async (_, vars) => {
      await invalidateGoals();
      setMilestoneInputs((prev) => ({ ...prev, [vars.annualGoalId]: '' }));
    },
  });

  const toggleMilestone = useMutation({
    mutationFn: ({ id, isCompleted }: { id: string; isCompleted: boolean }) =>
      dataClient.updateMilestone(userId, id, { isCompleted }),
    onSuccess: invalidateGoals,
  });

  const removeMilestone = useMutation({
    mutationFn: (id: string) => dataClient.deleteMilestone(userId, id),
    onSuccess: invalidateGoals,
  });

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setLifeAreaId(activeAreas[0]?.id ?? '');
    setGoalYear(String(year));
    setDescription('');
    setSuccessCriteria('');
    setTargetDate(`${year}-12-31`);
    setPriority('medium');
    setStatus('not_started');
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (goal: AnnualGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setLifeAreaId(goal.lifeAreaId);
    setGoalYear(String(goal.year));
    setDescription(goal.description);
    setSuccessCriteria(goal.successCriteria);
    setTargetDate(goal.targetDate ?? '');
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
    const parsed = annualGoalSchema.safeParse({
      title,
      lifeAreaId,
      year: goalYear,
      description,
      successCriteria,
      targetDate: targetDate.trim() ? targetDate : null,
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

  const filteredGoals = annualGoals.filter(
    (g) =>
      g.year === year &&
      (lifeAreaFilter === 'all' || g.lifeAreaId === lifeAreaFilter) &&
      (statusFilter === 'all' || g.status === statusFilter),
  );

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter annual goals by life area"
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

          <Select
            aria-label="Filter annual goals by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-36 h-8 text-xs"
          >
            <option value="all">All Statuses</option>
            {GOAL_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <Button size="sm" onClick={openCreateModal} disabled={activeAreas.length === 0}>
          <Plus className="h-4 w-4" />
          New Annual Goal
        </Button>
      </div>

      {activeAreas.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Add a Life Area first"
          description="Annual goals are organised by Life Area. Create at least one life area or load the Starter Template in Settings."
        />
      ) : filteredGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={`No annual goals for ${year}`}
          description="Establish clear annual intentions with success criteria and milestones."
          action={
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Create {year} Goal
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredGoals.map((goal) => {
            const goalMilestones = milestones.filter((m) => m.annualGoalId === goal.id);
            const linkedMonthly = monthlyGoals.filter((mg) => mg.annualGoalId === goal.id);
            const progress = calculateAnnualGoalProgress(goal, milestones, monthlyGoals);
            const isExpanded = expandedIds[goal.id] ?? true;

            return (
              <Card key={goal.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default">{areaMap.get(goal.lifeAreaId) ?? 'Life Area'}</Badge>
                      <Badge variant={goal.priority === 'high' ? 'solid' : 'muted'}>
                        {formatPriority(goal.priority)} Priority
                      </Badge>
                      <Badge variant={goal.status === 'completed' ? 'solid' : 'muted'}>
                        {formatGoalStatus(goal.status)}
                      </Badge>
                    </div>
                    <h3 className="text-base font-semibold text-ink">{goal.title}</h3>
                    {goal.description && (
                      <p className="text-xs text-ink-secondary leading-relaxed">{goal.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Select
                      aria-label={`Change status for ${goal.title}`}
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

                {/* Metadata & Success Criteria */}
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  {goal.successCriteria && (
                    <div className="rounded-control border border-line bg-subtle p-3">
                      <p className="font-medium text-ink">Success Criteria</p>
                      <p className="mt-1 text-ink-secondary leading-relaxed">{goal.successCriteria}</p>
                    </div>
                  )}
                  <div className="rounded-control border border-line bg-subtle p-3 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between text-ink-secondary">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        Target: {goal.targetDate ?? 'Flexible'}
                      </span>
                      <span>{linkedMonthly.length} monthly objectives</span>
                    </div>
                    <ProgressBar value={progress} label="Completion progress" showValue />
                  </div>
                </div>

                {/* Milestones & Quick Monthly Breakdown */}
                <div className="pt-2 border-t border-line">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedIds((prev) => ({ ...prev, [goal.id]: !isExpanded }))}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-ink hover:text-ink-secondary"
                    >
                      {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      Milestones ({goalMilestones.filter((m) => m.isCompleted).length}/{goalMilestones.length})
                    </button>

                    <Button variant="ghost" size="sm" onClick={() => onAddMonthlyForAnnual(goal)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Monthly Objective
                    </Button>
                  </div>

                  {isExpanded && (
                    <div className="mt-3 space-y-2">
                      {goalMilestones.map((ms) => (
                        <div
                          key={ms.id}
                          className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              toggleMilestone.mutate({ id: ms.id, isCompleted: !ms.isCompleted })
                            }
                            className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                ms.isCompleted
                                  ? 'border-ink bg-ink text-canvas'
                                  : 'border-ink-muted bg-canvas'
                              }`}
                            >
                              {ms.isCompleted && <Check className="h-3 w-3" />}
                            </span>
                            <span
                              className={`text-xs truncate ${
                                ms.isCompleted ? 'line-through text-ink-secondary' : 'text-ink'
                              }`}
                            >
                              {ms.title}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeMilestone.mutate(ms.id)}
                            aria-label={`Remove milestone ${ms.title}`}
                            className="text-ink-secondary hover:text-ink p-1"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const nextTitle = (milestoneInputs[goal.id] ?? '').trim();
                          if (!nextTitle) return;
                          addMilestone.mutate({ annualGoalId: goal.id, title: nextTitle });
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          placeholder="Add a milestone..."
                          value={milestoneInputs[goal.id] ?? ''}
                          onChange={(e) =>
                            setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                          }
                          className="h-8 flex-1 rounded-control border border-line bg-canvas px-3 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                        />
                        <Button type="submit" variant="secondary" size="sm">
                          Add
                        </Button>
                      </form>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Annual Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingGoal ? 'Edit Annual Goal' : 'New Annual Goal'}
        description="Connect a long-term ambition to a Life Area and clear success criteria."
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="annual-goal-form"
              loading={createGoal.isPending || updateGoal.isPending}
            >
              {editingGoal ? 'Save Changes' : 'Create Annual Goal'}
            </Button>
          </>
        }
      >
        <form id="annual-goal-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Goal title"
            placeholder="e.g. Develop strong brand design skills"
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
            placeholder="Why does this goal matter this year?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
          />

          <Textarea
            label="Success criteria"
            placeholder="What concrete outcome defines completion?"
            value={successCriteria}
            onChange={(e) => setSuccessCriteria(e.target.value)}
            error={errors.successCriteria}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Target date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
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
                  {opt.label}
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
        description="Its milestones will be removed; any linked monthly goals will remain as standalone objectives."
        confirmLabel="Delete"
        loading={deleteGoal.isPending}
      />
    </div>
  );
}
