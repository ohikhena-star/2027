import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Skeleton, ToastProvider } from '@/components/ui';
import { AppShell } from '@/components/layout/AppShell';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { PlanningProvider } from '@/context/PlanningContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { AuthPage } from '@/features/auth/AuthPage';
import { OnboardingPage } from '@/features/auth/OnboardingPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { FinancePage } from '@/features/finance/FinancePage';
import { GoalsPage } from '@/features/goals/GoalsPage';
import { HabitsPage } from '@/features/habits/HabitsPage';
import { JournalPage } from '@/features/journal/JournalPage';
import { LifeAreasPage } from '@/features/life-areas/LifeAreasPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { PlannerPage } from '@/features/planner/PlannerPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
});

function AuthenticatedRoutes() {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthPage />;
  }

  if (profile && !profile.onboardingCompleted) {
    return <OnboardingPage />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/life-areas" element={<LifeAreasPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/goals" element={<GoalsPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
        <Route path="/habits" element={<HabitsPage />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/journal" element={<JournalPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <PreferencesProvider>
            <PlanningProvider>
              <BrowserRouter>
                <AuthenticatedRoutes />
              </BrowserRouter>
            </PlanningProvider>
          </PreferencesProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
