import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  Select,
  Skeleton,
  Textarea,
  useToast,
} from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { usePreferences } from '@/context/PreferencesContext';
import { formatPlanningPeriod, formatShortDate, isCurrentRealPeriod, toIsoDateString } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { JournalEntry } from '@/types/domain';
import { JournalEntryModal } from './JournalEntryModal';
import { JOURNAL_TYPE_OPTIONS, computeMonthlyReviewMetrics, formatJournalType } from './journalHelpers';

type JournalTab = 'entries' | 'review';

/**
 * Journal & Monthly Reflection workspace supporting categorized entries and live Monthly Reviews.
 */
export function JournalPage() {
  const { session } = useAuth();
  const { actualToday, planningPeriod } = usePlanning();
  const { formatCurrency } = usePreferences();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session!.id;

  const [activeTab, setActiveTab] = useState<JournalTab>('entries');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<JournalEntry | null>(null);

  const [reflectionNotes, setReflectionNotes] = useState('');
  const [challengesAndLessons, setChallengesAndLessons] = useState('');
  const [achievementsNotes, setAchievementsNotes] = useState('');

  const defaultDateIso = isCurrentRealPeriod(planningPeriod, actualToday)
    ? toIsoDateString(actualToday)
    : `${planningPeriod.year}-${String(planningPeriod.month).padStart(2, '0')}-01`;

  const { data: entries = [], isLoading: loadingEntries } = useQuery({
    queryKey: ['journalEntries', userId],
    queryFn: () => dataClient.listJournalEntries(userId),
  });
  const { data: lifeAreas = [] } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });
  const { data: monthlyReview } = useQuery({
    queryKey: ['monthlyReview', userId, planningPeriod.year, planningPeriod.month],
    queryFn: () => dataClient.getMonthlyReview(userId, planningPeriod.year, planningPeriod.month),
  });
  const { data: monthlyGoals = [] } = useQuery({
    queryKey: ['monthlyGoals', userId],
    queryFn: () => dataClient.listMonthlyGoals(userId),
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ['tasks', userId],
    queryFn: () => dataClient.listTasks(userId),
  });
  const { data: habits = [] } = useQuery({
    queryKey: ['habits', userId],
    queryFn: () => dataClient.listHabits(userId),
  });
  const { data: habitLogs = [] } = useQuery({
    queryKey: ['habitLogs', userId],
    queryFn: () => dataClient.listHabitLogs(userId),
  });
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions', userId],
    queryFn: () => dataClient.listTransactions(userId),
  });
  const { data: financeCategories = [] } = useQuery({
    queryKey: ['financeCategories', userId],
    queryFn: () => dataClient.listFinanceCategories(userId),
  });
  const { data: projects = [] } = useQuery({
    queryKey: ['projects', userId],
    queryFn: () => dataClient.listProjects(userId),
  });

  useEffect(() => {
    setReflectionNotes(monthlyReview?.reflectionNotes ?? '');
    setChallengesAndLessons(monthlyReview?.challengesAndLessons ?? '');
    setAchievementsNotes(monthlyReview?.achievementsNotes ?? '');
  }, [monthlyReview, planningPeriod.year, planningPeriod.month]);

  const deleteEntry = useMutation({
    mutationFn: (id: string) => dataClient.deleteJournalEntry(userId, id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['journalEntries', userId] });
      notify({ title: 'Entry deleted', tone: 'info' });
      setDeletingEntry(null);
    },
  });

  const saveReview = useMutation({
    mutationFn: () =>
      dataClient.upsertMonthlyReview(userId, {
        year: planningPeriod.year,
        month: planningPeriod.month,
        reflectionNotes,
        challengesAndLessons,
        achievementsNotes,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['monthlyReview', userId, planningPeriod.year, planningPeriod.month],
      });
      notify({ title: `${formatPlanningPeriod(planningPeriod)} review saved`, tone: 'success' });
    },
  });

  const areaMap = new Map(lifeAreas.map((a) => [a.id, a.name]));
  const filteredEntries = entries.filter(
    (e) => typeFilter === 'all' || e.entryType === typeFilter,
  );

  const metrics = computeMonthlyReviewMetrics({
    year: planningPeriod.year,
    month: planningPeriod.month,
    monthlyGoals,
    tasks,
    habits,
    habitLogs,
    transactions,
    financeCategories,
    projects,
    lifeAreas,
  });

  const handleSaveReview = (e: FormEvent) => {
    e.preventDefault();
    saveReview.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Journal & Reflection</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Daily entries, prayer & gratitude notes, lessons learned, and Monthly Reviews.
          </p>
        </div>

        {activeTab === 'entries' && (
          <Button
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New Entry
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('entries')}
            className={`rounded-control px-3 py-1.5 text-xs font-medium ${
              activeTab === 'entries'
                ? 'bg-ink text-canvas'
                : 'text-ink-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            Journal Entries ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className={`rounded-control px-3 py-1.5 text-xs font-medium ${
              activeTab === 'review'
                ? 'bg-ink text-canvas'
                : 'text-ink-secondary hover:bg-subtle hover:text-ink'
            }`}
          >
            Monthly Review — {formatPlanningPeriod(planningPeriod)}
          </button>
        </div>

        {activeTab === 'entries' && (
          <Select
            aria-label="Filter journal entries by type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 text-xs w-44"
          >
            <option value="all">All Entry Types</option>
            {JOURNAL_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
        )}
      </div>

      {activeTab === 'entries' ? (
        loadingEntries ? (
          <div className="space-y-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : filteredEntries.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No journal entries yet"
            description="Record daily reflections, gratitude, prayer points, wins, or lessons learned."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingEntry(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Write First Entry
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {filteredEntries.map((entry) => (
              <Card key={entry.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="default">{formatJournalType(entry.entryType)}</Badge>
                      {entry.lifeAreaId && areaMap.get(entry.lifeAreaId) && (
                        <Badge variant="muted">{areaMap.get(entry.lifeAreaId)}</Badge>
                      )}
                      <span className="text-xs text-ink-secondary">{formatShortDate(entry.entryDate)}</span>
                    </div>
                    {entry.title && <h2 className="text-sm font-semibold text-ink">{entry.title}</h2>}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEntry(entry);
                        setModalOpen(true);
                      }}
                      aria-label="Edit journal entry"
                      className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingEntry(entry)}
                      aria-label="Delete journal entry"
                      className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{entry.content}</p>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Live Monthly Snapshot */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <p className="text-xs text-ink-secondary">Monthly Goals</p>
              <p className="mt-1 text-xl font-semibold text-ink">
                {metrics.goalsCompleted} completed · {metrics.goalsNotCompleted} incomplete
              </p>
            </Card>
            <Card>
              <p className="text-xs text-ink-secondary">Tasks & Carry-Forwards</p>
              <p className="mt-1 text-xl font-semibold text-ink">
                {metrics.tasksCompleted} completed · {metrics.tasksCarriedForward} carried forward
              </p>
            </Card>
            <Card>
              <p className="text-xs text-ink-secondary">Habits Maintained</p>
              <p className="mt-1 text-xl font-semibold text-ink">
                {metrics.habitCompletions} check-ins ({metrics.habitConsistencyPercent}%)
              </p>
            </Card>
            <Card>
              <p className="text-xs text-ink-secondary">Personal Finance</p>
              <p className="mt-1 text-sm font-semibold text-ink tabular-nums">
                In {formatCurrency(metrics.personalIncome)} · Out {formatCurrency(metrics.personalExpenses)}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-ink-secondary">Business Finance</p>
              <p className="mt-1 text-sm font-semibold text-ink tabular-nums">
                In {formatCurrency(metrics.businessIncome)} · Out {formatCurrency(metrics.businessExpenses)}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-ink-secondary">Learning & Projects</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {metrics.learningTasksCompleted}/{metrics.learningTasksTotal} learning tasks ·{' '}
                {metrics.activeProjectsCount} active projects
              </p>
            </Card>
          </div>

          {/* Reflection Form */}
          <form onSubmit={handleSaveReview}>
            <Card className="space-y-4">
              <CardHeader
                title={`${formatPlanningPeriod(planningPeriod)} Reflection`}
                description="Summarize what moved forward, what challenged you, and what to carry into next month."
                action={
                  <Button type="submit" size="sm" loading={saveReview.isPending}>
                    Save Monthly Review
                  </Button>
                }
              />

              <Textarea
                label="Monthly summary & highlights"
                placeholder="How did this month feel overall?"
                rows={3}
                value={reflectionNotes}
                onChange={(e) => setReflectionNotes(e.target.value)}
              />

              <Textarea
                label="Personal achievements & project developments"
                placeholder="Key milestones, wins, and creative progress"
                rows={3}
                value={achievementsNotes}
                onChange={(e) => setAchievementsNotes(e.target.value)}
              />

              <Textarea
                label="Challenges & lessons learned"
                placeholder="What would you adjust next month?"
                rows={3}
                value={challengesAndLessons}
                onChange={(e) => setChallengesAndLessons(e.target.value)}
              />
            </Card>
          </form>
        </div>
      )}

      <JournalEntryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingEntry={editingEntry}
        defaultDateIso={defaultDateIso}
        lifeAreas={lifeAreas}
      />

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        onClose={() => setDeletingEntry(null)}
        onConfirm={() => deletingEntry && deleteEntry.mutate(deletingEntry.id)}
        title="Delete journal entry?"
        description="This entry will be permanently removed."
        confirmLabel="Delete"
        loading={deleteEntry.isPending}
      />
    </div>
  );
}
