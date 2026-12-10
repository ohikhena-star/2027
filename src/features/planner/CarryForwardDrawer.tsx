import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { Badge, Button, EmptyState, Modal, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { formatShortDate } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { AnnualGoal, LifeArea, Project, Task } from '@/types/domain';

interface CarryForwardDrawerProps {
  open: boolean;
  onClose: () => void;
  unfinishedTasks: Task[];
  defaultTargetDate: string;
  lifeAreas: LifeArea[];
  projects: Project[];
  annualGoals: AnnualGoal[];
}

/**
 * Dedicated Carry-Forward modal ensuring incomplete past tasks are never auto-deleted,
 * and can be rescheduled with all original associations preserved or marked Cancelled.
 */
export function CarryForwardDrawer({
  open,
  onClose,
  unfinishedTasks,
  defaultTargetDate,
  lifeAreas,
  projects,
  annualGoals,
}: CarryForwardDrawerProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [targetDates, setTargetDates] = useState<Record<string, string>>({});

  const areaMap = new Map(lifeAreas.map((a) => [a.id, a.name]));
  const projectMap = new Map(projects.map((p) => [p.id, p.name]));
  const goalMap = new Map(annualGoals.map((g) => [g.id, g.title]));

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const carryMutation = useMutation({
    mutationFn: ({ id, dueDate }: { id: string; dueDate: string }) =>
      dataClient.carryForwardTask(userId, id, { dueDate }),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Task carried forward', tone: 'success' });
    },
    onError: (err) => notify({ title: 'Could not reschedule task', description: err.message, tone: 'error' }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'completed' | 'cancelled' }) =>
      dataClient.updateTask(userId, id, { status }),
    onSuccess: async (_, vars) => {
      await invalidate();
      notify({
        title: vars.status === 'completed' ? 'Task completed' : 'Task marked no longer relevant',
        tone: 'info',
      });
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Carry-Forward Incomplete Tasks"
      description="Unfinished tasks are never automatically deleted. Reschedule them while keeping all goal, project, and life area links intact."
      maxWidthClass="max-w-2xl"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      }
    >
      {unfinishedTasks.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="All caught up"
          description="There are no overdue or unfinished tasks waiting to be carried forward."
        />
      ) : (
        <div className="max-h-[60vh] overflow-y-auto space-y-3 pr-1">
          {unfinishedTasks.map((task) => {
            const chosenDate = targetDates[task.id] ?? defaultTargetDate;
            return (
              <div key={task.id} className="rounded-card border border-line bg-canvas p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-ink">{task.title}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default">{areaMap.get(task.lifeAreaId) ?? 'Life Area'}</Badge>
                      {task.projectId && projectMap.get(task.projectId) && (
                        <Badge variant="muted">{projectMap.get(task.projectId)}</Badge>
                      )}
                      {task.annualGoalId && goalMap.get(task.annualGoalId) && (
                        <Badge variant="muted">Goal: {goalMap.get(task.annualGoalId)}</Badge>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-ink-secondary">
                    Due: {task.dueDate ? formatShortDate(task.dueDate) : 'Unscheduled'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line">
                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      aria-label={`New date for ${task.title}`}
                      value={chosenDate}
                      onChange={(e) =>
                        setTargetDates((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      className="h-8 rounded-control border border-line bg-canvas px-2 text-xs text-ink"
                    />
                    <Button
                      size="sm"
                      onClick={() => carryMutation.mutate({ id: task.id, dueDate: chosenDate })}
                      loading={carryMutation.isPending}
                    >
                      Carry Forward
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => statusMutation.mutate({ id: task.id, status: 'completed' })}
                    >
                      Complete
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => statusMutation.mutate({ id: task.id, status: 'cancelled' })}
                      title="Mark no longer relevant"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Not Relevant
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
