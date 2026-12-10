import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { Button, Card, ProgressBar, Skeleton } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { AiAssistantModal } from '@/features/ai-assistant/AiAssistantModal';
import { formatPlanningPeriod } from '@/lib/dates';
import { dataClient } from '@/services/dataClient';
import type { AnnualGoal } from '@/types/domain';
import { AnnualGoalsSection } from './AnnualGoalsSection';
import { MonthlyGoalsSection } from './MonthlyGoalsSection';
import { calculateAnnualGoalProgress } from './goalHelpers';

type GoalsTab = 'monthly' | 'annual' | 'unfinished';

/**
 * Unified My Goals workspace connecting Annual Goals, Milestones, Monthly Objectives,
 * and Unfinished Objective Review.
 */
export function GoalsPage() {
  const { session } = useAuth();
  const { planningPeriod } = usePlanning();
  const userId = session!.id;

  const [activeTab, setActiveTab] = useState<GoalsTab>('annual');
  const [preselectedAnnualGoal, setPreselectedAnnualGoal] = useState<AnnualGoal | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const { data: lifeAreas = [], isLoading: loadingAreas } = useQuery({
    queryKey: ['lifeAreas', userId],
    queryFn: () => dataClient.listLifeAreas(userId),
  });

  const { data: annualGoals = [], isLoading: loadingAnnual } = useQuery({
    queryKey: ['annualGoals', userId],
    queryFn: () => dataClient.listAnnualGoals(userId),
  });

  const { data: monthlyGoals = [], isLoading: loadingMonthly } = useQuery({
    queryKey: ['monthlyGoals', userId],
    queryFn: () => dataClient.listMonthlyGoals(userId),
  });

  const { data: milestones = [], isLoading: loadingMilestones } = useQuery({
    queryKey: ['milestones', userId],
    queryFn: () => dataClient.listMilestones(userId),
  });

  const isLoading = loadingAreas || loadingAnnual || loadingMonthly || loadingMilestones;

  const yearGoals = annualGoals.filter((g) => g.year === planningPeriod.year && g.status !== 'cancelled');
  const avgAnnualProgress =
    yearGoals.length > 0
      ? Math.round(
          yearGoals.reduce(
            (sum, g) => sum + calculateAnnualGoalProgress(g, milestones, monthlyGoals),
            0,
          ) / yearGoals.length,
        )
      : 0;

  const currentMonthGoals = monthlyGoals.filter(
    (g) => g.year === planningPeriod.year && g.month === planningPeriod.month && g.status !== 'cancelled',
  );
  const currentMonthDone = currentMonthGoals.filter((g) => g.status === 'completed').length;
  const monthProgress =
    currentMonthGoals.length > 0 ? Math.round((currentMonthDone / currentMonthGoals.length) * 100) : 0;

  const unfinishedCount = monthlyGoals.filter((g) => {
    const isUnfinished = g.status === 'not_started' || g.status === 'in_progress' || g.status === 'paused';
    const isUpToCurrent =
      g.year < planningPeriod.year ||
      (g.year === planningPeriod.year && g.month <= planningPeriod.month);
    return isUnfinished && isUpToCurrent;
  }).length;

  const handleAddMonthlyForAnnual = (annualGoal: AnnualGoal) => {
    setPreselectedAnnualGoal(annualGoal);
    setActiveTab('monthly');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">My Goals</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Connect {planningPeriod.year} annual ambitions to {formatPlanningPeriod(planningPeriod)} objectives and
            milestones.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setAiModalOpen(true)}>
          <Sparkles className="h-3.5 w-3.5" />
          AI Planning Assistant
        </Button>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-ink-secondary">{planningPeriod.year} Annual Goals</p>
          <p className="mt-1 text-xl font-semibold text-ink">{yearGoals.length}</p>
          <div className="mt-3">
            <ProgressBar value={avgAnnualProgress} label="Average progress" showValue />
          </div>
        </Card>

        <Card>
          <p className="text-xs text-ink-secondary">{formatPlanningPeriod(planningPeriod)} Objectives</p>
          <p className="mt-1 text-xl font-semibold text-ink">
            {currentMonthDone} / {currentMonthGoals.length}
          </p>
          <div className="mt-3">
            <ProgressBar value={monthProgress} label="Monthly completion" showValue />
          </div>
        </Card>

        <Card>
          <p className="text-xs text-ink-secondary">Unfinished Objectives</p>
          <p className="mt-1 text-xl font-semibold text-ink">{unfinishedCount}</p>
          <p className="mt-3 text-xs text-ink-secondary">
            Preserved across months so you can review or move them forward.
          </p>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-line flex items-center gap-6 overflow-x-auto">
        {(
          [
            { id: 'annual', label: `Annual Goals (${yearGoals.length})` },
            { id: 'monthly', label: `${formatPlanningPeriod(planningPeriod)} (${currentMonthGoals.length})` },
            { id: 'unfinished', label: `Review Unfinished (${unfinishedCount})` },
          ] as { id: GoalsTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-ink text-ink'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : activeTab === 'annual' ? (
        <AnnualGoalsSection
          year={planningPeriod.year}
          lifeAreas={lifeAreas}
          annualGoals={annualGoals}
          monthlyGoals={monthlyGoals}
          milestones={milestones}
          onAddMonthlyForAnnual={handleAddMonthlyForAnnual}
        />
      ) : (
        <MonthlyGoalsSection
          planningPeriod={planningPeriod}
          lifeAreas={lifeAreas}
          annualGoals={annualGoals}
          monthlyGoals={monthlyGoals}
          reviewUnfinishedMode={activeTab === 'unfinished'}
          preselectedAnnualGoal={preselectedAnnualGoal}
          onClearPreselectedAnnualGoal={() => setPreselectedAnnualGoal(null)}
        />
      )}

      <AiAssistantModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        annualGoals={annualGoals}
      />
    </div>
  );
}
