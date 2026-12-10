import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, FolderKanban, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { formatShortDate } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { Project } from '@/types/domain';
import { ProjectModal } from './ProjectModal';
import {
  PROJECT_CATEGORY_OPTIONS,
  PROJECT_STATUS_OPTIONS,
  calculateProjectProgress,
  formatProjectStatus,
} from './projectHelpers';

/**
 * Projects overview listing all business and personal project workspaces with status filtering and progress.
 */
export function ProjectsPage() {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  const { data: projects = [], isLoading: loadingProjects } = useQuery({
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

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dataClient.deleteProject(userId, id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['projects', userId] }),
        queryClient.invalidateQueries({ queryKey: ['milestones', userId] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
        queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
      ]);
      notify({ title: 'Project deleted', tone: 'info' });
      setDeletingProject(null);
    },
    onError: (err) => notify({ title: 'Failed to delete project', description: err.message, tone: 'error' }),
  });

  const filteredProjects = projects.filter(
    (p) =>
      (statusFilter === 'all' || p.status === statusFilter) &&
      (categoryFilter === 'all' || p.category === categoryFilter),
  );

  const activeCount = projects.filter((p) => p.status === 'active').length;
  const planningCount = projects.filter((p) => p.status === 'planning').length;
  const onHoldCount = projects.filter((p) => p.status === 'on_hold' || p.status === 'paused').length;
  const completedCount = projects.filter((p) => p.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Projects</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Dedicated workspaces for business ventures and personal projects.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditingProject(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* Status Summary Strip */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-ink-secondary">Active</p>
          <p className="mt-1 text-xl font-semibold text-ink">{activeCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-secondary">Planning</p>
          <p className="mt-1 text-xl font-semibold text-ink">{planningCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-secondary">On Hold / Paused</p>
          <p className="mt-1 text-xl font-semibold text-ink">{onHoldCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-ink-secondary">Completed</p>
          <p className="mt-1 text-xl font-semibold text-ink">{completedCount}</p>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 border-b border-line pb-3">
        <Select
          aria-label="Filter projects by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 text-xs w-36"
        >
          <option value="all">All Statuses</option>
          {PROJECT_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter projects by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-8 text-xs w-36"
        >
          <option value="all">All Categories</option>
          {PROJECT_CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </div>

      {loadingProjects ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description="Create a business or personal project to track milestones, tasks, and notes."
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditingProject(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create Project
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredProjects.map((project) => {
            const projMilestones = milestones.filter((m) => m.projectId === project.id);
            const projTasks = tasks.filter((t) => t.projectId === project.id);
            const progress = calculateProjectProgress(project, milestones, tasks);

            return (
              <Card key={project.id} interactive className="flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={project.status === 'active' || project.status === 'completed' ? 'solid' : 'default'}>
                        {formatProjectStatus(project.status)}
                      </Badge>
                      <Badge variant="muted" className="capitalize">
                        {project.category}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProject(project);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${project.name}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingProject(project)}
                        aria-label={`Delete ${project.name}`}
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <Link
                      to={`/projects/${project.id}`}
                      className="text-base font-semibold text-ink hover:underline"
                    >
                      {project.name}
                    </Link>
                    {project.description && (
                      <p className="mt-1 text-xs text-ink-secondary leading-relaxed line-clamp-2">
                        {project.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-line">
                  <ProgressBar value={progress} label="Progress" showValue />

                  <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
                    <span>
                      {projMilestones.length} milestones · {projTasks.length} tasks
                    </span>
                    <div className="flex items-center gap-3">
                      {project.targetCompletionDate && (
                        <span className="hidden sm:inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatShortDate(project.targetCompletionDate)}
                        </span>
                      )}
                      <Link
                        to={`/projects/${project.id}`}
                        className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                      >
                        Open
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingProject={editingProject}
        lifeAreas={lifeAreas}
      />

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={() => deletingProject && deleteMutation.mutate(deletingProject.id)}
        title={`Delete project "${deletingProject?.name ?? ''}"?`}
        description="Project milestones will be removed; any linked tasks will remain in your Planner."
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
