import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { Habit, HabitFrequency, LifeArea } from '@/types/domain';
import { WEEKDAY_OPTIONS } from './habitHelpers';

const habitSchema = z.object({
  title: z.string().min(2, 'Habit title must be at least 2 characters.'),
  description: z.string().max(300),
  lifeAreaId: z.string().min(1, 'Select a life area.'),
  frequencyType: z.enum(['daily', 'specific_days', 'weekly_target']),
  selectedDays: z.array(z.number()),
  targetPerWeek: z.number().int().min(1).max(7).nullable(),
});

interface HabitModalProps {
  open: boolean;
  onClose: () => void;
  editingHabit: Habit | null;
  lifeAreas: LifeArea[];
}

/**
 * Create / Edit modal for recurring habits and routines.
 */
export function HabitModal({ open, onClose, editingHabit, lifeAreas }: HabitModalProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const activeAreas = lifeAreas.filter((a) => a.isActive);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [frequencyType, setFrequencyType] = useState<HabitFrequency>('daily');
  const [selectedDays, setSelectedDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [targetPerWeek, setTargetPerWeek] = useState('3');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingHabit) {
      setTitle(editingHabit.title);
      setDescription(editingHabit.description);
      setLifeAreaId(editingHabit.lifeAreaId);
      setFrequencyType(editingHabit.frequencyType);
      setSelectedDays(editingHabit.selectedDays);
      setTargetPerWeek(String(editingHabit.targetPerWeek ?? 3));
    } else {
      setTitle('');
      setDescription('');
      setLifeAreaId(activeAreas[0]?.id ?? '');
      setFrequencyType('daily');
      setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
      setTargetPerWeek('3');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingHabit?.id]);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['habits', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (input: z.infer<typeof habitSchema>) => dataClient.createHabit(userId, input),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Habit created', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to create habit', description: err.message, tone: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: z.infer<typeof habitSchema> }) =>
      dataClient.updateHabit(userId, id, input),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Habit updated', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to update habit', description: err.message, tone: 'error' }),
  });

  const toggleDay = (dayVal: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});

    const resolvedDays =
      frequencyType === 'daily'
        ? [0, 1, 2, 3, 4, 5, 6]
        : frequencyType === 'specific_days'
          ? selectedDays
          : [0, 1, 2, 3, 4, 5, 6];

    if (frequencyType === 'specific_days' && resolvedDays.length === 0) {
      setErrors({ selectedDays: 'Select at least one day of the week.' });
      return;
    }

    const parsed = habitSchema.safeParse({
      title,
      description,
      lifeAreaId,
      frequencyType,
      selectedDays: resolvedDays,
      targetPerWeek:
        frequencyType === 'weekly_target'
          ? Number(targetPerWeek) || 3
          : frequencyType === 'daily'
            ? 7
            : resolvedDays.length,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }

    if (editingHabit) {
      updateMutation.mutate({ id: editingHabit.id, input: parsed.data });
    } else {
      createMutation.mutate(parsed.data);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingHabit ? 'Edit Habit' : 'New Habit'}
      description="Build consistent recurring routines separate from one-off tasks."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="habit-form"
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {editingHabit ? 'Save Changes' : 'Create Habit'}
          </Button>
        </>
      }
    >
      <form id="habit-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Habit title"
          placeholder="e.g. Daily Prayer"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          required
        />

        <Textarea
          label="Description"
          placeholder="Optional routine cue or intention"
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
            label="Frequency"
            value={frequencyType}
            onChange={(e) => setFrequencyType(e.target.value as HabitFrequency)}
          >
            <option value="daily">Daily</option>
            <option value="specific_days">Specific Days of Week</option>
            <option value="weekly_target">Weekly Target</option>
          </Select>
        </div>

        {frequencyType === 'specific_days' && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-ink">Selected days</p>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_OPTIONS.map((day) => {
                const active = selectedDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`rounded-control px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-canvas text-ink-secondary border-line hover:text-ink'
                    }`}
                  >
                    {day.short}
                  </button>
                );
              })}
            </div>
            {errors.selectedDays && <p className="text-xs text-ink">{errors.selectedDays}</p>}
          </div>
        )}

        {frequencyType === 'weekly_target' && (
          <Input
            label="Times per week"
            type="number"
            min={1}
            max={7}
            value={targetPerWeek}
            onChange={(e) => setTargetPerWeek(e.target.value)}
          />
        )}
      </form>
    </Modal>
  );
}
