import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { DEFAULT_CURRENCY_CODE } from '@/config/currencies';
import { formatCurrency as formatWithCode } from '@/lib/currency';
import { useAuth } from './AuthContext';

interface PreferencesContextValue {
  currencyCode: string;
  formatCurrency: (amount: number) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

/**
 * Exposes central currency formatting and user preference helpers across the app.
 */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth();
  const currencyCode = profile?.currencyCode ?? DEFAULT_CURRENCY_CODE;

  const formatCurrency = useCallback(
    (amount: number) => formatWithCode(amount, currencyCode),
    [currencyCode],
  );

  const value = useMemo(() => ({ currencyCode, formatCurrency }), [currencyCode, formatCurrency]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}
