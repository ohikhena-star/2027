import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  subtle?: boolean;
  interactive?: boolean;
}

/**
 * Clean monochromatic card container with subtle light-grey borders and no heavy shadows.
 */
export function Card({ className, subtle = false, interactive = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card border border-line p-5',
        subtle ? 'bg-subtle' : 'bg-canvas',
        interactive && 'transition-colors duration-150 hover:border-ink/40 focus-within:border-ink',
        className,
      )}
      {...props}
    />
  );
}

export interface CardHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * Standardized card header for consistent typography hierarchy and action placement.
 */
export function CardHeader({ title, description, action, className }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-4 mb-4', className)}>
      <div className="min-w-0">
        <h3 className="text-sm font-medium text-ink leading-snug">{title}</h3>
        {description && <p className="mt-1 text-xs text-ink-secondary leading-relaxed">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
