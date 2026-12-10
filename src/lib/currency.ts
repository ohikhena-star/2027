import { DEFAULT_CURRENCY_CODE, getCurrencyOption } from '@/config/currencies';

/**
 * Formats a numeric amount using the user's configured currency code via Intl.NumberFormat.
 * Never hardcodes currency symbols in UI components.
 */
export function formatCurrency(amount: number, currencyCode: string = DEFAULT_CURRENCY_CODE): string {
  const option = getCurrencyOption(currencyCode);
  try {
    return new Intl.NumberFormat(option.locale, {
      style: 'currency',
      currency: option.code,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${option.symbol}${amount.toLocaleString()}`;
  }
}
