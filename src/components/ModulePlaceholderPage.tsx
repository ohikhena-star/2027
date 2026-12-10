import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';

interface ModulePlaceholderPageProps {
  title: string;
  phaseLabel: string;
  description: string;
  icon: LucideIcon;
}

/**
 * Honest placeholder for modules scheduled in upcoming development phases.
 */
export function ModulePlaceholderPage({
  title,
  phaseLabel,
  description,
  icon,
}: ModulePlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-1 text-sm text-ink-secondary">{phaseLabel}</p>
      </div>
      <Card>
        <EmptyState
          icon={icon}
          title={`${title} — Scheduled for ${phaseLabel}`}
          description={description}
          action={
            <Link to="/">
              <Button variant="secondary" size="sm">
                Return to Dashboard
              </Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
