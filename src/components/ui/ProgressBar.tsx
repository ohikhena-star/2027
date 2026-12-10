import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  value: number; // 0 to 100
  label?: string;
  showValue?: boolean;
  className?: string;
}

/**
 * Strictly monochromatic progress indicator using black fill on a light-grey track.
 */
export function ProgressBar({ value, label, showValue = false, className }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div className={cn('space-y-1', className)}>
      {(label || showValue) && (
        <div className="flex items-center justify-between text-xs">
          {label ? <span className="text-ink-secondary">{label}</span> : <span />}
          {showValue && <span className="font-medium text-ink tabular-nums">{clamped}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? 'Progress'}
        className="h-1.5 w-full overflow-hidden rounded-full bg-subtle border border-line"
      >
        <div
          className="h-full rounded-full bg-ink transition-all duration-200"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
