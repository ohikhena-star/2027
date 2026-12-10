import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { JournalEntry, JournalEntryType, LifeArea } from '@/types/domain';
import { JOURNAL_TYPE_OPTIONS } from './journalHelpers';

const entrySchema = z.object({
  entryType: z.enum(['daily', 'gratitude', 'prayer', 'win', 'challenge', 'lesson', 'note']),
  entryDate: z.string().min(10, 'Choose a valid date.'),
  lifeAreaId: z.string().nullable(),
  title: z.string().max(140),
  content: z.string().min(2, 'Write at least a few words.'),
});

interface JournalEntryModalProps {
  open: boolean;
  onClose: () => void;
  editingEntry: JournalEntry | null;
  defaultDateIso: string;
  defaultType?: JournalEntryType;
  lifeAreas: LifeArea[];
}

/**
 * Reusable Create / Edit modal for journal entries, prayer notes, gratitude, and quick notes.
 */
export function JournalEntryModal({
  open,
  onClose,
  editingEntry,
  defaultDateIso,
  defaultType = 'daily',
  lifeAreas,
}: JournalEntryModalProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [entryType, setEntryType] = useState<JournalEntryType>(defaultType);
  const [entryDate, setEntryDate] = useState(defaultDateIso);
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingEntry) {
      setEntryType(editingEntry.entryType);
      setEntryDate(editingEntry.entryDate);
      setLifeAreaId(editingEntry.lifeAreaId ?? '');
      setTitle(editingEntry.title);
      setContent(editingEntry.content);
    } else {
      setEntryType(defaultType);
      setEntryDate(defaultDateIso);
      setLifeAreaId('');
      setTitle('');
      setContent('');
    }
  }, [open, editingEntry?.id, defaultDateIso, defaultType]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['journalEntries', userId] });

  const saveMutation = useMutation({
    mutationFn: (parsed: z.infer<typeof entrySchema>) =>
      editingEntry
        ? dataClient.updateJournalEntry(userId, editingEntry.id, parsed)
        : dataClient.createJournalEntry(userId, parsed),
    onSuccess: async () => {
      await invalidate();
      notify({ title: editingEntry ? 'Entry updated' : 'Entry saved', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Could not save entry', description: err.message, tone: 'error' }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = entrySchema.safeParse({
      entryType,
      entryDate,
      lifeAreaId: lifeAreaId || null,
      title,
      content,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }
    saveMutation.mutate(parsed.data);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEntry ? 'Edit Journal Entry' : 'New Journal Entry'}
      description="Capture daily reflections, gratitude, prayer points, wins, or lessons."
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="journal-form" loading={saveMutation.isPending}>
            {editingEntry ? 'Save Changes' : 'Save Entry'}
          </Button>
        </>
      }
    >
      <form id="journal-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            label="Entry type"
            value={entryType}
            onChange={(e) => setEntryType(e.target.value as JournalEntryType)}
          >
            {JOURNAL_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <Input
            label="Date"
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            error={errors.entryDate}
            required
          />

          <Select
            label="Life area (optional)"
            value={lifeAreaId}
            onChange={(e) => setLifeAreaId(e.target.value)}
          >
            <option value="">General</option>
            {lifeAreas.filter((a) => a.isActive).map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
        </div>

        <Input
          label="Title (optional)"
          placeholder="Short headline for this entry"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <Textarea
          label="Reflection / Note"
          placeholder="Write freely..."
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          error={errors.content}
          required
        />
      </form>
    </Modal>
  );
}
