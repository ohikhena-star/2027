import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { PRIMARY_NAV_ITEMS } from '@/config/navigation';
import { useAuth } from '@/context/AuthContext';
import { usePlanning } from '@/context/PlanningContext';
import { dataClient } from '@/services/dataClient';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui';

/**
 * Responsive monochromatic application shell separating Desktop sidebar and Mobile drawer/bottom navigation.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useAuth();
  const {
    actualTodayLabel,
    planningPeriodLabel,
    isActualCurrentMonth,
    shiftMonth,
    jumpToDefault2027,
    jumpToActualToday,
  } = usePlanning();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', session?.id],
    queryFn: () => dataClient.listNotifications(session!.id),
    enabled: Boolean(session?.id),
  });
  const unreadCount = notifications.filter((n) => !n.readAt).length;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center justify-between gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors',
      isActive
        ? 'bg-ink text-canvas'
        : 'text-ink-secondary hover:bg-subtle hover:text-ink',
    );

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-line lg:bg-canvas lg:sticky lg:top-0 lg:h-screen">
        <div className="px-5 py-6 border-b border-line">
          <div className="flex items-center justify-between">
            <span className="text-xl font-semibold tracking-tight text-ink">2027</span>
            <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
              {dataClient.mode === 'local' ? 'Local' : 'Cloud'}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">A year, intentionally lived.</p>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.path} to={item.path} end={item.path === '/'} className={navLinkClass}>
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{item.label}</span>
                </span>
                {!item.phaseReady && (
                  <span className="text-[10px] font-normal opacity-70">Soon</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-line space-y-1">
          <NavLink to="/notifications" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Notifications</span>
            </span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-subtle border border-line px-1.5 py-0.5 text-[10px] font-medium text-ink">
                {unreadCount}
              </span>
            )}
          </NavLink>
          <NavLink to="/settings" className={navLinkClass}>
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Settings</span>
            </span>
          </NavLink>
          <div className="pt-2 mt-2 border-t border-line flex items-center justify-between px-3 py-1.5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink truncate">{session?.displayName}</p>
              <p className="text-[11px] text-ink-secondary truncate">{session?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Sign out"
              title="Sign out"
              className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-1.5 -ml-1.5 rounded-control text-ink hover:bg-subtle"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="lg:hidden text-base font-semibold tracking-tight">2027</span>

              {/* Planning Period Switcher */}
              <div className="flex items-center gap-1 rounded-control border border-line bg-subtle px-1.5 py-1">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  aria-label="Previous planning month"
                  className="p-1 rounded hover:bg-canvas text-ink-secondary hover:text-ink"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 text-xs font-medium text-ink min-w-[104px] text-center">
                  {planningPeriodLabel}
                </span>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  aria-label="Next planning month"
                  className="p-1 rounded hover:bg-canvas text-ink-secondary hover:text-ink"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {planningPeriodLabel !== 'January 2027' && (
                <Button variant="ghost" size="sm" onClick={jumpToDefault2027} className="hidden sm:inline-flex">
                  Jan 2027
                </Button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 text-xs text-ink-secondary">
                <Calendar className="h-3.5 w-3.5" />
                <span>Today: {actualTodayLabel}</span>
                {!isActualCurrentMonth && (
                  <button
                    type="button"
                    onClick={jumpToActualToday}
                    className="underline underline-offset-2 text-ink hover:text-ink-secondary"
                  >
                    Go to current month
                  </button>
                )}
              </div>

              <NavLink
                to="/notifications"
                aria-label="Notifications"
                className="p-1.5 rounded-control border border-line bg-canvas text-ink-secondary hover:text-ink hover:bg-subtle lg:hidden"
              >
                <Bell className="h-4 w-4" />
              </NavLink>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-ink/30 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-canvas h-full border-r border-line flex flex-col">
            <div className="px-5 py-4 border-b border-line flex items-center justify-between">
              <div>
                <span className="text-lg font-semibold text-ink">2027</span>
                <p className="text-[11px] text-ink-secondary">Today: {actualTodayLabel}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-control text-ink-secondary hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav aria-label="Mobile drawer navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    className={navLinkClass}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {!item.phaseReady && <span className="text-[10px] opacity-70">Soon</span>}
                  </NavLink>
                );
              })}
              <div className="pt-3 mt-3 border-t border-line space-y-1">
                <NavLink to="/notifications" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                  <span className="flex items-center gap-2.5">
                    <Bell className="h-4 w-4 shrink-0" />
                    <span>Notifications</span>
                  </span>
                </NavLink>
                <NavLink to="/settings" className={navLinkClass} onClick={() => setMobileMenuOpen(false)}>
                  <span className="flex items-center gap-2.5">
                    <Settings className="h-4 w-4 shrink-0" />
                    <span>Settings</span>
                  </span>
                </NavLink>
              </div>
            </nav>
            <div className="p-4 border-t border-line flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink truncate">{session?.displayName}</p>
                <p className="text-[11px] text-ink-secondary truncate">{session?.email}</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void signOut();
                }}
              >
                Sign out
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-line bg-canvas grid grid-cols-5 h-16"
      >
        {[PRIMARY_NAV_ITEMS[0], PRIMARY_NAV_ITEMS[1], PRIMARY_NAV_ITEMS[2], PRIMARY_NAV_ITEMS[7]].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-medium',
                  isActive ? 'text-ink' : 'text-ink-secondary',
                )
              }
            >
              <Icon className="h-4 w-4" strokeWidth={1.75} />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </NavLink>
          );
        })}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium',
              isActive ? 'text-ink' : 'text-ink-secondary',
            )
          }
        >
          <Settings className="h-4 w-4" strokeWidth={1.75} />
          <span>Settings</span>
        </NavLink>
      </nav>
    </div>
  );
}
