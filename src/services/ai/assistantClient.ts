export interface AiSuggestionDraft {
  id: string;
  kind: 'monthly_goal' | 'task' | 'schedule_review';
  title: string;
  description: string;
  suggestedDueDate?: string;
  approved: boolean;
}

const aiEndpoint = import.meta.env.VITE_AI_ENDPOINT as string | undefined;

export const isAiConfigured = Boolean(aiEndpoint);

/**
 * Phase 8 AI Planning Assistant client interface.
 * Connects to a backend or Supabase Edge Function when VITE_AI_ENDPOINT is provided.
 */
export async function requestGoalBreakdown(annualGoalTitle: string): Promise<AiSuggestionDraft[]> {
  if (!aiEndpoint) {
    throw new Error('AI Planning Assistant endpoint is not configured yet.');
  }
  const response = await fetch(`${aiEndpoint}/goal-breakdown`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ annualGoalTitle }),
  });
  if (!response.ok) {
    throw new Error('Failed to fetch AI planning suggestions.');
  }
  return (await response.json()) as AiSuggestionDraft[];
}
