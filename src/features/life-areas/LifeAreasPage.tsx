import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  Textarea,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { LifeArea } from '@/types/domain';

const lifeAreaSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.').max(60, 'Keep name under 60 characters.'),
  description: z.string().max(240, 'Description must be under 240 characters.'),
});

/**
 * Full CRUD management for personal Life Management Categories.
 */
export function LifeAreasPage() {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<LifeArea | null>(null);
  const [deletingArea, setDeletingArea] = useState<LifeArea | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: lifeAreas = [], isLoading, isError, error } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['lifeAreas', userId] });

  const createMutation = useMutation({
    mutationFn: (input: { name: string; description: string }) => dataClient.createLifeArea(userId, input),
    onSuccess: async () => {
      await invalidate();
      await queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] });
      notify({ title: 'Life area created', tone: 'success' });
      closeModal();
    },
    onError: (err) => {
      notify({ title: 'Failed to create life area', description: err.message, tone: 'error' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: { name?: string; description?: string; isActive?: boolean } }) =>
      dataClient.updateLifeArea(userId, id, input),
    onSuccess: async () => {
      await invalidate();
      await queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] });
      notify({ title: 'Life area updated', tone: 'success' });
      closeModal();
    },
    onError: (err) => {
      notify({ title: 'Failed to update life area', description: err.message, tone: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dataClient.deleteLifeArea(userId, id),
    onSuccess: async () => {
      await invalidate();
      await queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] });
      notify({ title: 'Life area deleted', tone: 'info' });
      setDeletingArea(null);
    },
    onError: (err) => {
      notify({ title: 'Cannot delete life area', description: err.message, tone: 'error' });
      setDeletingArea(null);
    },
  });

  const openCreateModal = () => {
    setEditingArea(null);
    setName('');
    setDescription('');
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (area: LifeArea) => {
    setEditingArea(area);
    setName(area.name);
    setDescription(area.description);
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingArea(null);
    setErrors({});
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = lifeAreaSchema.safeParse({ name, description });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }

    if (editingArea) {
      updateMutation.mutate({ id: editingArea.id, input: parsed.data });
    } else {
      createMutation.mutate(parsed.data);
    }
  };

  const visibleAreas = lifeAreas.filter((area) => (showArchived ? !area.isActive : area.isActive));
  const archivedCount = lifeAreas.filter((a) => !a.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Life Areas</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Organise your goals, projects, habits, and reflections across core dimensions of your life.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {archivedCount > 0 && (
            <Button variant="secondary" size="sm" onClick={() => setShowArchived((prev) => !prev)}>
              {showArchived ? 'Show Active' : `Archived (${archivedCount})`}
            </Button>
          )}
          <Button size="sm" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Life Area
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
      ) : isError ? (
        <Card subtle>
          <p className="text-sm text-ink">
            Unable to load life areas: {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </Card>
      ) : visibleAreas.length === 0 ? (
        <EmptyState
          icon={Layers}
          title={showArchived ? 'No archived life areas' : 'No life areas yet'}
          description={
            showArchived
              ? 'Archived categories appear here when you hide a life area.'
              : 'Create your own life categories or load the 2027 Starter Template in Settings.'
          }
          action={
            !showArchived && (
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Create First Life Area
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {visibleAreas.map((area) => (
            <Card key={area.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-sm font-semibold text-ink truncate">{area.name}</h2>
                    {!area.isActive && <Badge variant="muted">Archived</Badge>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(area)}
                      aria-label={`Edit ${area.name}`}
                      className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateMutation.mutate({ id: area.id, input: { isActive: !area.isActive } })
                      }
                      aria-label={area.isActive ? `Archive ${area.name}` : `Restore ${area.name}`}
                      title={area.isActive ? 'Archive' : 'Restore'}
                      className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                    >
                      {area.isActive ? <Archive className="h-3.5 w-3.5" /> : <ArchiveRestore className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingArea(area)}
                      aria-label={`Delete ${area.name}`}
                      className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-ink-secondary leading-relaxed">
                  {area.description || 'No description provided.'}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingArea ? 'Edit Life Area' : 'New Life Area'}
        description="Life areas help group goals, tasks, habits, and reflections intentionally."
        footer={
          <>
            <Button variant="secondary" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="life-area-form"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {editingArea ? 'Save Changes' : 'Create Life Area'}
            </Button>
          </>
        }
      >
        <form id="life-area-form" onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Name"
            placeholder="e.g. Creative Practice"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            required
          />
          <Textarea
            label="Description"
            placeholder="What belongs in this life area?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingArea)}
        onClose={() => setDeletingArea(null)}
        onConfirm={() => deletingArea && deleteMutation.mutate(deletingArea.id)}
        title={`Delete "${deletingArea?.name ?? ''}"?`}
        description="If this area is linked to existing tasks or habits, archive it instead."
        confirmLabel="Delete"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
