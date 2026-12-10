import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  ProgressBar,
  Select,
  Skeleton,
  Textarea,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { TaskModal } from '@/features/planner/TaskModal';
import { formatShortDate } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { ProjectStatus, Task, TaskStatus } from '@/types/domain';
import { ProjectModal } from './ProjectModal';
import {
  PROJECT_STATUS_OPTIONS,
  calculateProjectProgress,
  formatProjectStatus,
} from './projectHelpers';

/**
 * Dedicated workspace for a single project: status, progress, milestones, project tasks, and notes.
 */
export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', userId],
    queryFn: () => dataClient.listProjects(userId),
  });
  const { data: lifeAreas = [] } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });
  const { data: milestones = [] } = useQuery({
    queryKey: ['milestones', userId],
    queryFn: () => dataClient.listMilestones(userId),
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', userId],
    queryFn: () => dataClient.listTasks(userId),
  });
  const { data: annualGoals = [] } = useQuery({
    queryKey: ['annualGoals', userId],
    queryFn: () => dataClient.listAnnualGoals(userId),
  });
  const { data: monthlyGoals = [] } = useQuery({
    queryKey: ['monthlyGoals', userId],
    queryFn: () => dataClient.listMonthlyGoals(userId),
  });

  const project = projects.find((p) => p.id === projectId);

  useEffect(() => {
    if (project) {
      setNotesDraft(project.notes);
    }
  }, [project?.id, project?.notes]);

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['projects', userId] }),
      queryClient.invalidateQueries({ queryKey: ['milestones', userId] }),
      queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const updateProject = useMutation({
    mutationFn: (input: { status?: ProjectStatus; notes?: string }) =>
      dataClient.updateProject(userId, project!.id, input),
    onSuccess: async () => {
      await invalidateAll();
      notify({ title: 'Project updated', tone: 'success' });
    },
  });

  const deleteProject = useMutation({
    mutationFn: () => dataClient.deleteProject(userId, project!.id),
    onSuccess: async () => {
      await invalidateAll();
      notify({ title: 'Project deleted', tone: 'info' });
      navigate('/projects');
    },
  });

  const addMilestone = useMutation({
    mutationFn: (title: string) =>
      dataClient.createMilestone(userId, { projectId: project!.id, title, targetDate: null }),
    onSuccess: async () => {
      await invalidateAll();
      setMilestoneTitle('');
    },
  });

  const toggleMilestone = useMutation({
    mutationFn: ({ id, isCompleted }: { id: string; isCompleted: boolean }) =>
      dataClient.updateMilestone(userId, id, { isCompleted }),
    onSuccess: invalidateAll,
  });

  const removeMilestone = useMutation({
    mutationFn: (id: string) => dataClient.deleteMilestone(userId, id),
    onSuccess: invalidateAll,
  });

  const toggleTaskStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      dataClient.updateTask(userId, id, { status }),
    onSuccess: invalidateAll,
  });

  const deleteTask = useMutation({
    mutationFn: (id: string) => dataClient.deleteTask(userId, id),
    onSuccess: async () => {
      await invalidateAll();
      setDeletingTask(null);
      notify({ title: 'Task deleted', tone: 'info' });
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  if (!project) {
    return (
      <EmptyState
        icon={ArrowLeft}
        title="Project not found"
        description="This project may have been deleted or does not exist."
        action={
          <Link to="/projects">
            <Button variant="secondary" size="sm">
              Back to Projects
            </Button>
          </Link>
        }
      />
    );
  }

  const projectMilestones = milestones.filter((m) => m.projectId === project.id);
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  const progress = calculateProjectProgress(project, milestones, tasks);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3 border-b border-line pb-5">
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={project.status === 'active' || project.status === 'completed' ? 'solid' : 'default'}>
                {formatProjectStatus(project.status)}
              </Badge>
              <Badge variant="muted" className="capitalize">
                {project.category}
              </Badge>
              {project.targetCompletionDate && (
                <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                  <Calendar className="h-3.5 w-3.5" />
                  Target: {formatShortDate(project.targetCompletionDate)}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink">{project.name}</h1>
            {project.description && (
              <p className="text-sm text-ink-secondary max-w-2xl">{project.description}</p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Select
              aria-label="Project status"
              value={project.status}
              onChange={(e) => updateProject.mutate({ status: e.target.value as ProjectStatus })}
              className="h-8 text-xs w-32"
            >
              {PROJECT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
            <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(true)} aria-label="Delete project">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <ProgressBar value={progress} label="Overall project progress" showValue className="pt-2" />
      </div>

      {/* Main Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Milestones */}
        <Card className="space-y-4">
          <CardHeader
            title={`Milestones (${projectMilestones.filter((m) => m.isCompleted).length}/${projectMilestones.length})`}
            description="Key checkpoints toward completing this project."
          />

          <div className="space-y-2">
            {projectMilestones.length === 0 ? (
              <p className="text-xs text-ink-secondary">No milestones added yet.</p>
            ) : (
              projectMilestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex items-center justify-between gap-2 rounded-control border border-line px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => toggleMilestone.mutate({ id: ms.id, isCompleted: !ms.isCompleted })}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        ms.isCompleted ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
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
              ))
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!milestoneTitle.trim()) return;
                addMilestone.mutate(milestoneTitle.trim());
              }}
              className="flex items-center gap-2 pt-2"
            >
              <input
                type="text"
                placeholder="Add project milestone..."
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                className="h-8 flex-1 rounded-control border border-line bg-canvas px-3 text-xs text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
              />
              <Button type="submit" variant="secondary" size="sm">
                Add
              </Button>
            </form>
          </div>
        </Card>

        {/* Project Tasks */}
        <Card className="space-y-4">
          <CardHeader
            title={`Tasks (${projectTasks.filter((t) => t.status === 'completed').length}/${projectTasks.length})`}
            description="Tasks linked to this project stay synced with your Planner."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            }
          />

          {projectTasks.length === 0 ? (
            <p className="text-xs text-ink-secondary">No tasks assigned to this project yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {projectTasks.map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          toggleTaskStatus.mutate({
                            id: task.id,
                            status: done ? 'not_started' : 'completed',
                          })
                        }
                        aria-label={`Toggle ${task.title}`}
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          done ? 'border-ink bg-ink text-canvas' : 'border-ink-muted bg-canvas'
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0">
                        <p className={`text-xs font-medium truncate ${done ? 'line-through text-ink-secondary' : 'text-ink'}`}>
                          {task.title}
                        </p>
                        {task.dueDate && (
                          <p className="text-[11px] text-ink-secondary">Due {formatShortDate(task.dueDate)}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setTaskModalOpen(true);
                        }}
                        aria-label={`Edit ${task.title}`}
                        className="p-1 text-ink-secondary hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingTask(task)}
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
      </div>

      {/* Project Notes */}
      <Card className="space-y-3">
        <CardHeader
          title="Project Notes"
          description="Keep research, decisions, procurement notes, or launch checklists here."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateProject.mutate({ notes: notesDraft })}
              loading={updateProject.isPending}
              disabled={notesDraft === project.notes}
            >
              Save Notes
            </Button>
          }
        />
        <Textarea
          aria-label="Project notes"
          rows={5}
          placeholder="Write project notes..."
          value={notesDraft}
          onChange={(e) => setNotesDraft(e.target.value)}
        />
      </Card>

      <ProjectModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingProject={project}
        lifeAreas={lifeAreas}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteProject.mutate()}
        title={`Delete "${project.name}"?`}
        description="Project milestones will be removed; linked tasks will remain in your Planner."
        confirmLabel="Delete"
        loading={deleteProject.isPending}
      />

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        editingTask={editingTask}
        defaultProjectId={project.id}
        lifeAreas={lifeAreas}
        projects={projects}
        annualGoals={annualGoals}
        monthlyGoals={monthlyGoals}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => deletingTask && deleteTask.mutate(deletingTask.id)}
        title={`Delete task "${deletingTask?.title ?? ''}"?`}
        description="This task will be permanently removed."
        confirmLabel="Delete"
        loading={deleteTask.isPending}
      />
    </div>
  );
}
