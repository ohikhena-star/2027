import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Sparkles } from 'lucide-react';
import { Button, Input, Modal, Select, Textarea, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { isAiConfigured, requestGoalBreakdown, type AiSuggestionDraft } from '@/services/ai/assistantClient';
import { dataClient } from '@/services/dataClient';
import type { AnnualGoal } from '@/types/domain';

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
  annualGoals: AnnualGoal[];
  suggestionFetcher?: (goalTitle: string) => Promise<AiSuggestionDraft[]>;
}

/**
 * Modular AI Planning Assistant modal.
 * Shows an unconfigured notice when VITE_AI_ENDPOINT is unset, and requires explicit user
 * approval of editable drafts before writing any monthly objective or task.
 */
export function AiAssistantModal({
  open,
  onClose,
  annualGoals,
  suggestionFetcher = requestGoalBreakdown,
}: AiAssistantModalProps) {
  const { session } = useAuth();
  const { planningPeriod } = usePlanning();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const userId = session?.id ?? '';

  const [selectedGoalId, setSelectedGoalId] = useState(annualGoals[0]?.id ?? '');
  const [drafts, setDrafts] = useState<AiSuggestionDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedGoal = annualGoals.find((g) => g.id === selectedGoalId) ?? annualGoals[0];

  const handleGenerate = async () => {
    if (!selectedGoal) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const results = await suggestionFetcher(selectedGoal.title);
      setDrafts(results);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI service unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveSelected = async () => {
    if (!selectedGoal || !userId) return;
    const approvedDrafts = drafts.filter((d) => d.approved);
    if (approvedDrafts.length === 0) return;

    setApplying(true);
    try {
      for (const draft of approvedDrafts) {
        if (draft.kind === 'monthly_goal') {
          await dataClient.createMonthlyGoal(userId, {
            annualGoalId: selectedGoal.id,
            lifeAreaId: selectedGoal.lifeAreaId,
            year: planningPeriod.year,
            month: planningPeriod.month,
            title: draft.title,
            description: draft.description,
            deadline: draft.suggestedDueDate ?? null,
            priority: selectedGoal.priority,
          });
        } else {
          await dataClient.createTask(userId, {
            title: draft.title,
            description: draft.description,
            lifeAreaId: selectedGoal.lifeAreaId,
            projectId: null,
            annualGoalId: selectedGoal.id,
            monthlyGoalId: null,
            startDate: null,
            dueDate: draft.suggestedDueDate ?? null,
            priority: selectedGoal.priority,
            estimatedMinutes: null,
            notes: 'Added via AI Planning Assistant',
          });
        }
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['monthlyGoals', userId] }),
        queryClient.invalidateQueries({ queryKey: ['tasks', userId] }),
        queryClient.invalidateQueries({ queryKey: ['dashboardSummary', userId] }),
      ]);
      notify({ title: `Added ${approvedDrafts.length} approved items`, tone: 'success' });
      setDrafts([]);
      onClose();
    } finally {
      setApplying(false);
    }
  };

  const canRun = isAiConfigured || suggestionFetcher !== requestGoalBreakdown;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="AI Planning Assistant"
      description="Optional assistant for breaking goals into editable objectives and tasks. Nothing is saved without your approval."
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {drafts.some((d) => d.approved) && (
            <Button onClick={handleApproveSelected} loading={applying}>
              <Check className="h-3.5 w-3.5" />
              Approve & Add Selected
            </Button>
          )}
        </>
      }
    >
      {!canRun ? (
        <div className="rounded-card border border-line bg-subtle p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Sparkles className="h-4 w-4" />
            <span>AI Endpoint Not Configured</span>
          </div>
          <p className="text-xs text-ink-secondary leading-relaxed">
            This optional enhancement is currently offline because <code className="text-ink">VITE_AI_ENDPOINT</code>{' '}
            is not set. All planning features in 2027 work without it.
          </p>
        </div>
      ) : annualGoals.length === 0 ? (
        <p className="text-xs text-ink-secondary">Create at least one Annual Goal first to generate a breakdown.</p>
      ) : (
        <div className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Select
                label="Annual goal to break down"
                value={selectedGoal?.id ?? ''}
                onChange={(e) => setSelectedGoalId(e.target.value)}
              >
                {annualGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.year}: {g.title}
                  </option>
                ))}
              </Select>
            </div>
            <Button size="sm" onClick={handleGenerate} loading={loading}>
              Generate Drafts
            </Button>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-ink bg-subtle border border-line rounded-control p-2.5">
              {errorMsg}
            </p>
          )}

          {drafts.length > 0 && (
            <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
              {drafts.map((draft, idx) => (
                <div key={draft.id} className="rounded-card border border-line p-3 space-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.approved}
                      onChange={(e) =>
                        setDrafts((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, approved: e.target.checked } : d)),
                        )
                      }
                      className="h-4 w-4 rounded border-line accent-ink"
                    />
                    <span className="uppercase tracking-wider text-[10px] text-ink-secondary">
                      {draft.kind === 'monthly_goal' ? 'Monthly Objective' : 'Task'}
                    </span>
                  </label>
                  <Input
                    aria-label={`Draft title ${idx + 1}`}
                    value={draft.title}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d)),
                      )
                    }
                  />
                  <Textarea
                    aria-label={`Draft description ${idx + 1}`}
                    rows={2}
                    value={draft.description}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((d, i) => (i === idx ? { ...d, description: e.target.value } : d)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
