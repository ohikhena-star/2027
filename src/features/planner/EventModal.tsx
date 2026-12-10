import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';
import type { CalendarEvent, CalendarEventType, LifeArea, Project } from '@/types/domain';
import { EVENT_TYPE_OPTIONS, getEventDateIso } from './plannerHelpers';

const eventSchema = z.object({
  title: z.string().min(2, 'Event title must be at least 2 characters.'),
  description: z.string().max(400),
  eventType: z.enum(['meeting', 'learning', 'outing', 'appointment', 'milestone', 'reminder', 'other']),
  lifeAreaId: z.string().nullable(),
  projectId: z.string().nullable(),
  date: z.string().min(10, 'Choose a valid date.'),
  startTime: z.string(),
  endTime: z.string(),
  isAllDay: z.boolean(),
});

interface EventModalProps {
  open: boolean;
  onClose: () => void;
  editingEvent: CalendarEvent | null;
  defaultDateIso: string;
  lifeAreas: LifeArea[];
  projects: Project[];
}

/**
 * Create/Edit modal for central calendar events (meetings, outings, learning sessions, appointments).
 */
export function EventModal({
  open,
  onClose,
  editingEvent,
  defaultDateIso,
  lifeAreas,
  projects,
}: EventModalProps) {
  const { session } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventType, setEventType] = useState<CalendarEventType>('meeting');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [date, setDate] = useState(defaultDateIso);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [isAllDay, setIsAllDay] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingEvent) {
      setTitle(editingEvent.title);
      setDescription(editingEvent.description);
      setEventType(editingEvent.eventType);
      setLifeAreaId(editingEvent.lifeAreaId ?? '');
      setProjectId(editingEvent.projectId ?? '');
      setDate(getEventDateIso(editingEvent.startAt));
      setIsAllDay(editingEvent.isAllDay);
      if (!editingEvent.isAllDay && editingEvent.startAt.includes('T')) {
        const d = new Date(editingEvent.startAt);
        if (!Number.isNaN(d.getTime())) {
          setStartTime(
            `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
          );
        }
      }
      if (editingEvent.endAt && editingEvent.endAt.includes('T')) {
        const d = new Date(editingEvent.endAt);
        if (!Number.isNaN(d.getTime())) {
          setEndTime(
            `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
          );
        }
      }
    } else {
      setTitle('');
      setDescription('');
      setEventType('meeting');
      setLifeAreaId('');
      setProjectId('');
      setDate(defaultDateIso);
      setStartTime('09:00');
      setEndTime('10:00');
      setIsAllDay(false);
    }
  }, [open, editingEvent, defaultDateIso]);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['calendarEvents', userId] }),
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
    ]);
  };

  const createMutation = useMutation({
    mutationFn: (payload: Parameters<typeof dataClient.createCalendarEvent>[1]) =>
      dataClient.createCalendarEvent(userId, payload),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Event scheduled', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to schedule event', description: err.message, tone: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Parameters<typeof dataClient.updateCalendarEvent>[2];
    }) => dataClient.updateCalendarEvent(userId, id, payload),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Event updated', tone: 'success' });
      onClose();
    },
    onError: (err) => notify({ title: 'Failed to update event', description: err.message, tone: 'error' }),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = eventSchema.safeParse({
      title,
      description,
      eventType,
      lifeAreaId: lifeAreaId || null,
      projectId: projectId || null,
      date,
      startTime,
      endTime,
      isAllDay,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }

    const startAt = parsed.data.isAllDay
      ? `${parsed.data.date}T00:00:00`
      : `${parsed.data.date}T${parsed.data.startTime || '09:00'}:00`;
    const endAt = parsed.data.isAllDay
      ? null
      : `${parsed.data.date}T${parsed.data.endTime || '10:00'}:00`;

    const payload = {
      title: parsed.data.title,
      description: parsed.data.description,
      eventType: parsed.data.eventType,
      lifeAreaId: parsed.data.lifeAreaId,
      projectId: parsed.data.projectId,
      startAt,
      endAt,
      isAllDay: parsed.data.isAllDay,
      recurrenceRule: null,
    };

    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingEvent ? 'Edit Scheduled Event' : 'Schedule Event'}
      description="Add meetings, learning sessions, outings, or personal appointments."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="event-form"
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {editingEvent ? 'Save Changes' : 'Schedule Event'}
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Event title"
          placeholder="e.g. Solo date at gallery"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          error={errors.title}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value as CalendarEventType)}
          >
            {EVENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={errors.date}
            required
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={isAllDay}
            onChange={(e) => setIsAllDay(e.target.checked)}
            className="h-4 w-4 rounded border-line accent-ink"
          />
          All-day event
        </label>

        {!isAllDay && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Start time"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
            <Input
              label="End time"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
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

        <Textarea
          label="Description"
          placeholder="Location, agenda, or notes"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </form>
    </Modal>
  );
}
