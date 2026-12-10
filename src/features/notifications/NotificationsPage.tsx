import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { isCurrentRealPeriod, toIsoDateString } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import { notificationDispatcher } from '@/services/notifications/dispatcher';
import '@/services/notifications/inAppChannel';
import type { NotificationPreferences } from '@/types/domain';
import { buildRuleBasedReminders } from './reminderEngine';

type NotificationsTab = 'inbox' | 'preferences';

const PREF_LABELS: {
  key: keyof Omit<NotificationPreferences, 'userId' | 'channels' | 'updatedAt'>;
  label: string;
  description: string;
}[] = [
  { key: 'taskReminders', label: 'Task Reminders', description: 'Overdue and pending task alerts.' },
  { key: 'deadlineAlerts', label: 'Deadline Notifications', description: 'Tasks due within the next 48 hours.' },
  { key: 'habitReminders', label: 'Habit Reminders', description: 'Daily routine check-in prompts.' },
  { key: 'prayerReminders', label: 'Prayer Reminders', description: 'Dedicated spiritual & prayer routine alerts.' },
  { key: 'weeklyReviewReminder', label: 'Weekly Review Reminders', description: 'Prompts to review weekly progress.' },
  { key: 'monthlyPlanningReminder', label: 'Monthly Planning Reminders', description: 'Monthly objective & review check-ins.' },
  { key: 'milestoneAlerts', label: 'Project Milestone Alerts', description: 'Upcoming project milestone targets.' },
];

/**
 * In-App Notification Centre and User Preference Controls.
 */
export function NotificationsPage() {
  const { session } = useAuth();
  const { actualToday, planningPeriod } = usePlanning();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [activeTab, setActiveTab] = useState<NotificationsTab>('inbox');

  const referenceDateIso = isCurrentRealPeriod(planningPeriod, actualToday)
    ? toIsoDateString(actualToday)
    : `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;

  const { data: preferences, isLoading: loadingPrefs } = useQuery({
    queryKey: ['notificationPreferences', userId],
    queryFn: () => dataClient.getNotificationPreferences(userId),
  });
  const { data: notifications = [], isLoading: loadingNotes } = useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => dataClient.listNotifications(userId),
  });
  const { data: summary } = useQuery({
    queryKey: ['dashboardSummary', userId],
    queryFn: () => dataClient.getDashboardSummary(userId),
  });
  const { data: milestones = [] } = useQuery({
    queryKey: ['milestones', userId],
    queryFn: () => dataClient.listMilestones(userId),
  });

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
      queryClient.invalidateQueries({ queryKey: ['notificationPreferences', userId] }),
    ]);
  };

  const updatePrefs = useMutation({
    mutationFn: (patch: Parameters<typeof dataClient.updateNotificationPreferences>[1]) =>
      dataClient.updateNotificationPreferences(userId, patch),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'Notification preferences updated', tone: 'success' });
    },
  });

  const markRead = useMutation({
    mutationFn: (id: string) => dataClient.markNotificationRead(userId, id),
    onSuccess: invalidate,
  });

  const markAllRead = useMutation({
    mutationFn: () => dataClient.markAllNotificationsRead(userId),
    onSuccess: async () => {
      await invalidate();
      notify({ title: 'All notifications marked read', tone: 'info' });
    },
  });

  const deleteNote = useMutation({
    mutationFn: (id: string) => dataClient.deleteNotification(userId, id),
    onSuccess: invalidate,
  });

  const liveReminders = preferences && summary
    ? buildRuleBasedReminders({
        tasks: summary.tasks,
        habits: summary.habits,
        habitLogs: summary.habitLogs,
        projects: summary.projects,
        milestones,
        preferences,
        referenceDateIso,
        planningPeriod,
      })
    : [];

  const syncReminders = useMutation({
    mutationFn: async () => {
      const existingTitles = new Set(notifications.map((n) => n.title));
      let added = 0;
      for (const rem of liveReminders) {
        if (!existingTitles.has(rem.title)) {
          await notificationDispatcher.send('in_app', {
            userId,
            type: rem.type,
            title: rem.title,
            body: rem.body,
            scheduledFor: new Date().toISOString(),
            entityType: rem.entityType,
            entityId: rem.entityId,
          });
          added++;
        }
      }
      return added;
    },
    onSuccess: async (added) => {
      await invalidate();
      notify({
        title: added > 0 ? `${added} new reminder${added === 1 ? '' : 's'} added` : 'No new reminders',
        tone: 'info',
      });
    },
  });

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Notifications</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            In-app reminders and preference controls across tasks, habits, prayer, and milestones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'inbox' && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => syncReminders.mutate()}
                loading={syncReminders.isPending}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Check Reminders
              </Button>
              {unreadCount > 0 && (
                <Button variant="secondary" size="sm" onClick={() => markAllRead.mutate()}>
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark All Read
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-line pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('inbox')}
          className={`rounded-control px-3 py-1.5 text-xs font-medium ${
            activeTab === 'inbox' ? 'bg-ink text-canvas' : 'text-ink-secondary hover:bg-subtle hover:text-ink'
          }`}
        >
          Inbox ({unreadCount} unread)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('preferences')}
          className={`rounded-control px-3 py-1.5 text-xs font-medium ${
            activeTab === 'preferences'
              ? 'bg-ink text-canvas'
              : 'text-ink-secondary hover:bg-subtle hover:text-ink'
          }`}
        >
          Preferences
        </button>
      </div>

      {loadingPrefs || loadingNotes ? (
        <Skeleton className="h-40" />
      ) : activeTab === 'inbox' ? (
        <div className="space-y-6">
          {/* Live Rule-Based Preview */}
          <Card>
            <CardHeader
              title={`Active Reminders (${liveReminders.length})`}
              description="Live alerts matched to your current notification preferences."
            />
            {liveReminders.length === 0 ? (
              <p className="text-xs text-ink-secondary">No active reminders based on your preferences.</p>
            ) : (
              <ul className="divide-y divide-line">
                {liveReminders.map((rem) => (
                  <li key={rem.key} className="py-2.5 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-ink">{rem.title}</p>
                      <p className="text-xs text-ink-secondary">{rem.body}</p>
                    </div>
                    <Badge variant="muted" className="shrink-0 capitalize">
                      {rem.type.replace('_', ' ')}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Persisted Notification Feed */}
          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="Notification feed is empty"
              description='Click "Check Reminders" above to save active alerts into your inbox.'
            />
          ) : (
            <Card className="p-0 overflow-hidden">
              <ul className="divide-y divide-line">
                {notifications.map((note) => (
                  <li
                    key={note.id}
                    className={`p-4 flex items-start justify-between gap-3 ${
                      note.readAt ? 'bg-canvas' : 'bg-subtle/60'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {!note.readAt && <span className="h-2 w-2 rounded-full bg-ink shrink-0" />}
                        <p className="text-sm font-medium text-ink">{note.title}</p>
                      </div>
                      <p className="text-xs text-ink-secondary">{note.body}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!note.readAt && (
                        <button
                          type="button"
                          onClick={() => markRead.mutate(note.id)}
                          aria-label="Mark as read"
                          className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteNote.mutate(note.id)}
                        aria-label="Delete notification"
                        className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      ) : (
        <div className="space-y-6 max-w-2xl">
          <Card className="divide-y divide-line">
            {PREF_LABELS.map((item) => {
              const checked = preferences ? preferences[item.key] : true;
              return (
                <label
                  key={item.key}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{item.label}</p>
                    <p className="text-xs text-ink-secondary">{item.description}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => updatePrefs.mutate({ [item.key]: e.target.checked })}
                    className="h-4 w-4 rounded border-line accent-ink"
                  />
                </label>
              );
            })}
          </Card>

          <Card subtle>
            <CardHeader
              title="Delivery Channels"
              description="In-app notifications are active now; email and Web Push adapters can be enabled in future backend phases."
            />
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">In-App Notifications</span>
                <Badge variant="solid">Active</Badge>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <span>Email Notifications</span>
                <Badge variant="muted">Future Adapter</Badge>
              </div>
              <div className="flex items-center justify-between text-ink-secondary">
                <span>Web Push</span>
                <Badge variant="muted">Future Adapter</Badge>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
