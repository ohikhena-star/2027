import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { AnnualGoal, LifeArea, MonthlyGoal, Priority, Project, Task, TaskStatus } from '@/types/domain';
import { TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from './plannerHelpers';

const taskSchema = z.object({
  title: z.string().min(2, 'Task title must be at least 2 characters.'),
  description: z.string().max(500),
  lifeAreaId: z.string().min(1, 'Select a life area.'),
  projectId: z.string().nullable(),
  annualGoalId: z.string().nullable(),
  monthlyGoalId: z.string().nullable(),
  startDate: z.string().nullable(),
  dueDate: z.string().nullable(),
  priority: z.enum(['high', 'medium', 'low']),
  status: z.enum(['not_started', 'in_progress', 'completed', 'cancelled']),
  estimatedMinutes: z.number().int().positive().nullable(),
  notes: z.string().max(1000),
});

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask: Task | null;
  defaultDueDate?: string | null;
  defaultMonthlyGoalId?: string | null;
  defaultProjectId?: string | null;
  lifeAreas: LifeArea[];
  projects: Project[];
  annualGoals: AnnualGoal[];
  monthlyGoals: MonthlyGoal[];
}

/**
 * Create/Edit modal for both goal-linked and standalone tasks.
 */
export function TaskModal({
  open,
  onClose,
  editingTask,
  defaultDueDate = null,
  defaultMonthlyGoalId = null,
  defaultProjectId = null,
  lifeAreas,
  projects,
  annualGoals,
  monthlyGoals,
}: TaskModalProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const activeAreas = lifeAreas.filter((a) => a.isActive);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [annualGoalId, setAnnualGoalId] = useState('');
  const [monthlyGoalId, setMonthlyGoalId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [status, setStatus] = useState<TaskStatus>('not_started');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    const currentActiveAreas = lifeAreas.filter((a) => a.isActive);
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setLifeAreaId(editingTask.lifeAreaId);
      setProjectId(editingTask.projectId ?? '');
      setAnnualGoalId(editingTask.annualGoalId ?? '');
      setMonthlyGoalId(editingTask.monthlyGoalId ?? '');
      setStartDate(editingTask.startDate ?? '');
      setDueDate(editingTask.dueDate ?? '');
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setEstimatedMinutes(editingTask.estimatedMinutes ? String(editingTask.estimatedMinutes) : '');
      setNotes(editingTask.notes);
    } else {
      const preMonthly = defaultMonthlyGoalId
        ? monthlyGoals.find((mg) => mg.id === defaultMonthlyGoalId)
        : null;
      setTitle('');
      setDescription('');
      setLifeAreaId(preMonthly?.lifeAreaId ?? currentActiveAreas[0]?.id ?? '');
      setProjectId(defaultProjectId ?? '');
      setAnnualGoalId(preMonthly?.annualGoalId ?? '');
      setMonthlyGoalId(preMonthly?.id ?? '');
      setStartDate('');
      setDueDate(defaultDueDate ?? '');
      setPriority(preMonthly?.priority ?? 'medium');
      setStatus('not_started');
      setEstimatedMinutes('');
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingTask?.id, defaultDueDate, defaultMonthlyGoalId, defaultProjectId]);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (input: z.infer<typeof taskSchema>) => dataClient.createTask(userId, input),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Task added', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to create task', description: err.message, tone: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: z.infer<typeof taskSchema> }) =>
      dataClient.updateTask(userId, id, input),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Task updated', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to update task', description: err.message, tone: 'error' }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsedMinutes = estimatedMinutes.trim() ? Number(estimatedMinutes) : null;
    const parsed = taskSchema.safeParse({
      title,
      description,
      lifeAreaId,
      projectId: projectId || null,
      annualGoalId: annualGoalId || null,
      monthlyGoalId: monthlyGoalId || null,
      startDate: startDate.trim() ? startDate : null,
      dueDate: dueDate.trim() ? dueDate : null,
      priority,
      status,
      estimatedMinutes: parsedMinutes !== null && !Number.isNaN(parsedMinutes) ? parsedMinutes : null,
      notes,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }

    if (editingTask) {
      updateMutation.mutate({ id: editingTask.id, input: parsed.data });
    } else {
      createMutation.mutate(parsed.data);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Edit Task' : 'New Task'}
      description="Create a task linked to a goal/project, or an independent daily/weekly activity."
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="task-form"
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {editingTask ? 'Save Changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Task title"
          placeholder="e.g. Watch lesson on brand positioning"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          required
        />

        <Textarea
          label="Description"
          placeholder="Optional details or checklist context"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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
            label="Project (optional)"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
          >
            <option value="">None</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Annual goal (optional)"
            value={annualGoalId}
            onChange={(e) => setAnnualGoalId(e.target.value)}
          >
            <option value="">None (Independent)</option>
            {annualGoals.map((ag) => (
              <option key={ag.id} value={ag.id}>
                {ag.year}: {ag.title}
              </option>
            ))}
          </Select>

          <Select
            label="Monthly objective (optional)"
            value={monthlyGoalId}
            onChange={(e) => {
              const nextId = e.target.value;
              setMonthlyGoalId(nextId);
              const mg = monthlyGoals.find((m) => m.id === nextId);
              if (mg?.annualGoalId) setAnnualGoalId(mg.annualGoalId);
              if (mg) setLifeAreaId(mg.lifeAreaId);
            }}
          >
            <option value="">None</option>
            {monthlyGoals.map((mg) => (
              <option key={mg.id} value={mg.id}>
                {mg.year}-{String(mg.month).padStart(2, '0')}: {mg.title}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Start date (optional)"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="Due date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
          <Input
            label="Est. minutes"
            type="number"
            min={5}
            step={5}
            placeholder="e.g. 45"
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            {TASK_PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
          >
            {TASK_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        </div>

        <Textarea
          label="Notes"
          placeholder="Links, reminders, or follow-up notes"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        {editingTask && editingTask.carryForwardCount > 0 && (
          <p className="text-xs text-ink-secondary">
            Originally due {editingTask.originalDueDate ?? 'Unscheduled'} · Carried forward{' '}
            {editingTask.carryForwardCount} {editingTask.carryForwardCount === 1 ? 'time' : 'times'}.
          </p>
        )}
      </form>
    </Modal>
  );
}
