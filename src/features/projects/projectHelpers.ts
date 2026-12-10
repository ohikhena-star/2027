import type { Milestone, Project, ProjectCategory, ProjectStatus, Task } from '@/types/domain';

export const PROJECT_STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
];

export const PROJECT_CATEGORY_OPTIONS: { value: ProjectCategory; label: string }[] = [
  { value: 'business', label: 'Business' },
  { value: 'personal', label: 'Personal' },
];

export function formatProjectStatus(status: ProjectStatus): string {
  return PROJECT_STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
}

/**
 * Computes 0-100 progress for a project from its milestones and non-cancelled tasks.
 */
export function calculateProjectProgress(
  project: Project,
  milestones: Milestone[],
  tasks: Task[],
): number {
  if (project.status === 'completed') return 100;

  const projMilestones = milestones.filter((m) => m.projectId === project.id);
  const projTasks = tasks.filter((t) => t.projectId === project.id && t.status !== 'cancelled');

  const totalUnits = projMilestones.length + projTasks.length;
  if (totalUnits > 0) {
    const completedUnits =
      projMilestones.filter((m) => m.isCompleted).length +
      projTasks.filter((t) => t.status === 'completed').length;
    return Math.round((completedUnits / totalUnits) * 100);
  }

  return project.status === 'active' ? 15 : 0;
}
