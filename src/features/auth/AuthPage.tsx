import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { dataClient } from '@/services/dataClient';

const signInSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

const signUpSchema = signInSchema.extend({
  displayName: z.string().min(2, 'Enter your name (at least 2 characters).'),
});

/**
 * Minimalist monochromatic authentication screen supporting Sign In and Sign Up.
 */
export function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError('');

    const schema = mode === 'signup' ? signUpSchema : signInSchema;
    const parsed = schema.safeParse(
      mode === 'signup' ? { displayName, email, password } : { email, password },
    );

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp({ email, password, displayName });
      } else {
        await signIn({ email, password });
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center rounded-control border border-line bg-subtle px-2.5 py-1 text-xs font-medium text-ink-secondary">
            {dataClient.mode === 'local' ? 'Local Workspace Mode' : 'Supabase Connected'}
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink">2027</h1>
          <p className="text-sm text-ink-secondary">A year, intentionally lived.</p>
        </div>

        <Card>
          <div className="flex border-b border-line mb-5 -mx-5 px-5">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setFieldErrors({});
                setSubmitError('');
              }}
              className={`pb-3 mr-6 text-sm font-medium border-b-2 transition-colors ${
                mode === 'signin'
                  ? 'border-ink text-ink'
                  : 'border-transparent text-ink-secondary hover:text-ink'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setFieldErrors({});
                setSubmitError('');
              }}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors ${
                mode === 'signup'
                  ? 'border-ink text-ink'
                  : 'border-transparent text-ink-secondary hover:text-ink'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'signup' && (
              <Input
                label="Your name"
                placeholder="e.g. Tolu"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                error={fieldErrors.displayName}
                required
              />
            )}

            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              required
            />

            <Input
              label="Password"
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              required
            />

            {submitError && (
              <div role="alert" className="rounded-control border border-ink bg-subtle px-3 py-2 text-xs text-ink">
                {submitError}
              </div>
            )}

            <Button type="submit" className="w-full" loading={submitting}>
              {mode === 'signup' ? 'Create 2027 Workspace' : 'Sign in'}
            </Button>
          </form>
        </Card>

        <p className="text-xs text-ink-secondary leading-relaxed">
          {dataClient.mode === 'local'
            ? 'Running without external credentials: accounts and planning data are stored locally in your browser and scoped per account.'
            : 'Protected by Supabase Authentication and Row-Level Security.'}
        </p>
      </div>
    </div>
  );
}
