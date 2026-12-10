import { useState } from 'react';
import { Check, Layers, Sparkles } from 'lucide-react';
import { Button, Card, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';

/**
 * First-run onboarding allowing users to load the 2027 Starter Template or start completely blank.
 */
export function OnboardingPage() {
  const { profile, applyStarterTemplate, startBlankWorkspace, signOut } = useAuth();
  const { notify } = useToast();
  const [submitting, setSubmitting] = useState<'starter' | 'blank' | null>(null);

  const handleStarter = async () => {
    setSubmitting('starter');
    try {
      await applyStarterTemplate();
      notify({
        title: '2027 Starter Template ready',
        description: 'Life areas, initial projects, suggested habits, and learning items have been added.',
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Could not apply starter template',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setSubmitting(null);
    }
  };

  const handleBlank = async () => {
    setSubmitting('blank');
    try {
      await startBlankWorkspace();
      notify({
        title: 'Blank workspace created',
        description: 'You can add custom life areas and entries whenever you are ready.',
        tone: 'info',
      });
    } catch (err) {
      notify({
        title: 'Could not initialize workspace',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div className="min-h-screen bg-canvas px-4 py-12 flex flex-col justify-center">
      <div className="mx-auto w-full max-w-3xl space-y-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary">Workspace Setup</p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              Welcome{profile?.displayName ? `, ${profile.displayName}` : ''}. Choose how to begin 2027.
            </h1>
            <p className="text-sm text-ink-secondary max-w-xl">
              You can start with the structured 2027 blueprint or begin with an empty workspace. Every seeded item can
              be edited, archived, or deleted at any time.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <Card className="flex flex-col justify-between border-ink">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-control bg-ink text-canvas">
                  <Sparkles className="h-4 w-4" />
                </span>
                <span className="text-xs font-medium text-ink">Recommended</span>
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">2027 Starter Template</h2>
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                  Pre-populates your workspace with the complete structure from your 2027 plan.
                </p>
              </div>
              <ul className="space-y-2 pt-2 border-t border-line text-xs text-ink">
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>10 Life Areas (Personal Development, Learning, Career, Finance, Faith, and more)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>6 Projects (.showme., ROMEfind, MEULY, OMEU HQ, Weekend Cake Co., Glow Desk)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>5 Suggested Habits (Prayer, Bible study, Reading, Exercise, Journaling)</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>3 Design Learning Activities (UTK, Chike Illustration, Brand Design Roadmap)</span>
                </li>
              </ul>
            </div>

            <Button
              className="mt-6 w-full"
              onClick={handleStarter}
              loading={submitting === 'starter'}
              disabled={submitting !== null}
            >
              Load 2027 Starter Template
            </Button>
          </Card>

          <Card className="flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-subtle text-ink">
                  <Layers className="h-4 w-4" />
                </span>
                <span className="text-xs text-ink-secondary">Minimal</span>
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">Blank Workspace</h2>
                <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                  Start with a clean slate and define your own life categories, projects, habits, and goals from scratch.
                </p>
              </div>
              <ul className="space-y-2 pt-2 border-t border-line text-xs text-ink-secondary">
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-ink" />
                  <span>Zero pre-seeded items or categories</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-ink" />
                  <span>Default planning period set to January 2027</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="h-3.5 w-3.5 mt-0.5 shrink-0 text-ink" />
                  <span>You can still load the starter template later in Settings</span>
                </li>
              </ul>
            </div>

            <Button
              variant="secondary"
              className="mt-6 w-full"
              onClick={handleBlank}
              loading={submitting === 'blank'}
              disabled={submitting !== null}
            >
              Start Blank
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
