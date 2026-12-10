import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { LifeArea, Project, ProjectCategory, ProjectStatus } from '@/types/domain';
import { PROJECT_CATEGORY_OPTIONS, PROJECT_STATUS_OPTIONS } from './projectHelpers';

const projectSchema = z.object({
  name: z.string().min(2, 'Project name must be at least 2 characters.'),
  description: z.string().max(500),
  category: z.enum(['business', 'personal']),
  lifeAreaId: z.string().nullable(),
  status: z.enum(['planning', 'active', 'paused', 'on_hold', 'completed']),
  startDate: z.string().nullable(),
  targetCompletionDate: z.string().nullable(),
  notes: z.string().max(2000),
});

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  editingProject: Project | null;
  lifeAreas: LifeArea[];
}

/**
 * Create / Edit modal for business and personal projects.
 */
export function ProjectModal({ open, onClose, editingProject, lifeAreas }: ProjectModalProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('business');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('planning');
  const [startDate, setStartDate] = useState('');
  const [targetCompletionDate, setTargetCompletionDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingProject) {
      setName(editingProject.name);
      setDescription(editingProject.description);
      setCategory(editingProject.category);
      setLifeAreaId(editingProject.lifeAreaId ?? '');
      setStatus(editingProject.status);
      setStartDate(editingProject.startDate ?? '');
      setTargetCompletionDate(editingProject.targetCompletionDate ?? '');
      setNotes(editingProject.notes);
    } else {
      const defaultArea = lifeAreas.find((a) => a.slug === 'projects-business' && a.isActive);
      setName('');
      setDescription('');
      setCategory('business');
      setLifeAreaId(defaultArea?.id ?? '');
      setStatus('planning');
      setStartDate('2027-01-01');
      setTargetCompletionDate('');
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingProject?.id]);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['projects', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (input: z.infer<typeof projectSchema>) => dataClient.createProject(userId, input),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Project created', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to create project', description: err.message, tone: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: z.infer<typeof projectSchema> }) =>
      dataClient.updateProject(userId, id, input),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Project updated', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to update project', description: err.message, tone: 'error' }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = projectSchema.safeParse({
      name,
      description,
      category,
      lifeAreaId: lifeAreaId || null,
      status,
      startDate: startDate.trim() ? startDate : null,
      targetCompletionDate: targetCompletionDate.trim() ? targetCompletionDate : null,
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

    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, input: parsed.data });
    } else {
      createMutation.mutate(parsed.data);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingProject ? 'Edit Project' : 'New Project'}
      description="Create a dedicated workspace for a business venture or personal project."
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="project-form"
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {editingProject ? 'Save Changes' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Project name"
          placeholder="e.g. Weekend Cake Co."
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
          required
        />

        <Textarea
          label="Description"
          placeholder="Scope, purpose, and planned timeline"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ProjectCategory)}
          >
            {PROJECT_CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
          >
            {PROJECT_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Select
            label="Life area (optional)"
            value={lifeAreaId}
            onChange={(e) => setLifeAreaId(e.target.value)}
          >
            <option value="">None</option>
            {lifeAreas.filter((a) => a.isActive).map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="Target completion date"
            type="date"
            value={targetCompletionDate}
            onChange={(e) => setTargetCompletionDate(e.target.value)}
          />
        </div>

        <Textarea
          label="Notes"
          placeholder="Key context, links, or next steps"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>
    </Modal>
  );
}
