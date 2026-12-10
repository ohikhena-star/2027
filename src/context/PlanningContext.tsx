import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_PLANNING_PERIOD,
  formatActualDate,
  formatPlanningPeriod,
  isCurrentRealPeriod,
  shiftPlanningPeriod,
} from '@/lib/dates';
import type { PlanningPeriod } from '@/types/domain';
import { useAuth } from './AuthContext';

interface PlanningContextValue {
  actualToday: Date;
  actualTodayLabel: string;
  planningPeriod: PlanningPeriod;
  planningPeriodLabel: string;
  isActualCurrentMonth: boolean;
  setPlanningPeriod: (period: PlanningPeriod) => void;
  shiftMonth: (delta: number) => void;
  jumpToDefault2027: () => void;
  jumpToActualToday: () => void;
}

const PlanningContext = createContext<PlanningContextValue | null>(null);

/**
 * Separates the user's real-world current date from their active planning period (January 2027 by default).
 */
export function PlanningProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const [actualToday] = useState<Date>(() => new Date());
  const [planningPeriod, setPlanningPeriod] = useState<PlanningPeriod>(DEFAULT_PLANNING_PERIOD);

  useEffect(() => {
    if (profile) {
      setPlanningPeriod({
        year: profile.defaultPlanningYear || DEFAULT_PLANNING_PERIOD.year,
        month: profile.defaultPlanningMonth || DEFAULT_PLANNING_PERIOD.month,
      });
    }
  }, [profile?.id, profile?.defaultPlanningYear, profile?.defaultPlanningMonth]);

  const shiftMonth = useCallback((delta: number) => {
    setPlanningPeriod((prev) => shiftPlanningPeriod(prev, delta));
  }, []);

  const jumpToDefault2027 = useCallback(() => {
    setPlanningPeriod(DEFAULT_PLANNING_PERIOD);
  }, []);

  const jumpToActualToday = useCallback(() => {
    const now = new Date();
    setPlanningPeriod({ year: now.getFullYear(), month: now.getMonth() + 1 });
  }, []);

  const value = useMemo<PlanningContextValue>(
    () => ({
      actualToday,
      actualTodayLabel: formatActualDate(actualToday),
      planningPeriod,
      planningPeriodLabel: formatPlanningPeriod(planningPeriod),
      isActualCurrentMonth: isCurrentRealPeriod(planningPeriod, actualToday),
      setPlanningPeriod,
      shiftMonth,
      jumpToDefault2027,
      jumpToActualToday,
    }),
    [actualToday, planningPeriod, shiftMonth, jumpToDefault2027, jumpToActualToday],
  );

  return <PlanningContext.Provider value={value}>{children}</PlanningContext.Provider>;
}

export function usePlanning() {
  const ctx = useContext(PlanningContext);
  if (!ctx) throw new Error('usePlanning must be used within PlanningProvider');
  return ctx;
}
