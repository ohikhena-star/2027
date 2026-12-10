import { useEffect, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { SUPPORTED_CURRENCIES } from '@/config/currencies';
import { Button, Card, CardHeader, Input, Select, useToast } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/currency';
import { dataClient } from '@/services/dataClient';

const settingsSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters.'),
  welcomeMessage: z.string().max(160, 'Welcome message must be 160 characters or less.'),
  currencyCode: z.string().min(3),
  defaultPlanningYear: z.coerce.number().int().min(2020).max(2040),
  defaultPlanningMonth: z.coerce.number().int().min(1).max(12),
});

const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

/**
 * Profile, central currency configuration, default planning period, and workspace template settings.
 */
export function SettingsPage() {
  const { profile, updateProfile, applyStarterTemplate } = useAuth();
  const { notify } = useToast();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [welcomeMessage, setWelcomeMessage] = useState(profile?.welcomeMessage ?? '');
  const [currencyCode, setCurrencyCode] = useState(profile?.currencyCode ?? 'NGN');
  const [defaultYear, setDefaultYear] = useState(String(profile?.defaultPlanningYear ?? 2027));
  const [defaultMonth, setDefaultMonth] = useState(String(profile?.defaultPlanningMonth ?? 1));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName);
    setWelcomeMessage(profile.welcomeMessage);
    setCurrencyCode(profile.currencyCode);
    setDefaultYear(String(profile.defaultPlanningYear));
    setDefaultMonth(String(profile.defaultPlanningMonth));
  }, [profile]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const parsed = settingsSchema.safeParse({
      displayName,
      welcomeMessage,
      currencyCode,
      defaultPlanningYear: defaultYear,
      defaultPlanningMonth: defaultMonth,
    });

    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }

    setSaving(true);
    try {
      await updateProfile(parsed.data);
      notify({
        title: 'Settings saved',
        description: `Currency set to ${parsed.data.currencyCode}.`,
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Failed to save settings',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApplyTemplate = async () => {
    setSeeding(true);
    try {
      await applyStarterTemplate();
      notify({
        title: 'Starter template applied',
        description: 'Life areas, projects, habits, and learning items have been added.',
        tone: 'success',
      });
    } catch (err) {
      notify({
        title: 'Unable to apply template',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure your profile, default currency, planning period, and workspace setup.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader
            title="Personal Profile"
            description="Used for your dashboard greeting and account identity."
          />
          <div className="space-y-4">
            <Input
              label="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              error={errors.displayName}
              required
            />
            <Input
              label="Personal dashboard message"
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              error={errors.welcomeMessage}
              hint="Shown beneath your greeting on the Dashboard."
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Currency & Localization"
            description="Central currency used across budgets, income, expenses, savings, and project funding."
          />
          <div className="grid gap-4 sm:grid-cols-2 items-end">
            <Select
              label="Default currency"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              error={errors.currencyCode}
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — {c.name}
                </option>
              ))}
            </Select>

            <div className="rounded-control border border-line bg-subtle px-3 py-2">
              <p className="text-[11px] text-ink-secondary">Format preview</p>
              <p className="text-sm font-medium text-ink">
                {formatCurrency(35000, currencyCode)} / {formatCurrency(50000, currencyCode)}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Default Planning Period"
            description="Select the initial month and year shown when you open 2027."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Default month"
              value={defaultMonth}
              onChange={(e) => setDefaultMonth(e.target.value)}
              error={errors.defaultPlanningMonth}
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
            <Input
              label="Default year"
              type="number"
              min={2020}
              max={2040}
              value={defaultYear}
              onChange={(e) => setDefaultYear(e.target.value)}
              error={errors.defaultPlanningYear}
            />
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Save Settings
          </Button>
        </div>
      </form>

      <Card subtle>
        <CardHeader
          title="Workspace Template & Storage"
          description={`Active storage adapter: ${
            dataClient.mode === 'local' ? 'Local Browser Storage (no external credentials)' : 'Supabase PostgreSQL'
          }`}
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs text-ink-secondary leading-relaxed">
            {profile?.starterTemplateApplied
              ? 'The 2027 Starter Template has already been applied to your workspace. All items remain fully editable.'
              : 'You started with a blank workspace. You can load the 2027 Starter Template anytime without overwriting existing custom life areas.'}
          </p>
          {!profile?.starterTemplateApplied && (
            <Button variant="secondary" size="sm" onClick={handleApplyTemplate} loading={seeding} className="shrink-0">
              Load Starter Template
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
