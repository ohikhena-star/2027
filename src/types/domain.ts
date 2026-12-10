export type Priority = 'high' | 'medium' | 'low';
export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'paused' | 'cancelled';
export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'cancelled';
export type ProjectCategory = 'business' | 'personal';
export type ProjectStatus = 'planning' | 'active' | 'paused' | 'on_hold' | 'completed';
export type HabitFrequency = 'daily' | 'specific_days' | 'weekly_target';
export type FinanceScope = 'personal' | 'business';
export type TransactionType = 'income' | 'expense';
export type TransactionStatus = 'expected' | 'actual';
export type SavingsGoalType = 'savings' | 'emergency_fund' | 'independence';
export type InvestmentEntryType = 'investment' | 'project_funding';
export type JournalEntryType =
  | 'daily'
  | 'gratitude'
  | 'prayer'
  | 'win'
  | 'challenge'
  | 'lesson'
  | 'note';
export type CalendarEventType =
  | 'meeting'
  | 'learning'
  | 'outing'
  | 'appointment'
  | 'milestone'
  | 'reminder'
  | 'other';

export interface UserSession {
  id: string;
  email: string;
  displayName: string;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  welcomeMessage: string;
  currencyCode: string;
  timezone: string;
  defaultPlanningYear: number;
  defaultPlanningMonth: number;
  onboardingCompleted: boolean;
  starterTemplateApplied: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LifeArea {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  lifeAreaId: string | null;
  name: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  startDate: string | null;
  targetCompletionDate: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  userId: string;
  lifeAreaId: string;
  title: string;
  description: string;
  frequencyType: HabitFrequency;
  selectedDays: number[];
  targetPerWeek: number | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HabitLog {
  id: string;
  userId: string;
  habitId: string;
  logDate: string; // YYYY-MM-DD
  completed: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  lifeAreaId: string;
  projectId: string | null;
  annualGoalId: string | null;
  monthlyGoalId: string | null;
  startDate: string | null;
  dueDate: string | null;
  plannedWeekStart: string | null;
  priority: Priority;
  status: TaskStatus;
  estimatedMinutes: number | null;
  notes: string;
  originalDueDate: string | null;
  carryForwardCount: number;
  lastCarriedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlanningPeriod {
  year: number;
  month: number; // 1-12
}

export interface AnnualGoal {
  id: string;
  userId: string;
  lifeAreaId: string;
  year: number;
  title: string;
  description: string;
  successCriteria: string;
  targetDate: string | null;
  priority: Priority;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyGoal {
  id: string;
  userId: string;
  annualGoalId: string | null;
  lifeAreaId: string;
  year: number;
  month: number;
  title: string;
  description: string;
  deadline: string | null;
  priority: Priority;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  userId: string;
  annualGoalId: string | null;
  projectId: string | null;
  title: string;
  targetDate: string | null;
  isCompleted: boolean;
  completedAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  lifeAreaId: string | null;
  projectId: string | null;
  title: string;
  description: string;
  eventType: CalendarEventType;
  startAt: string;
  endAt: string | null;
  isAllDay: boolean;
  recurrenceRule: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceCategory {
  id: string;
  userId: string;
  name: string;
  kind: TransactionType;
  scope: FinanceScope;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  scope: FinanceScope;
  type: TransactionType;
  categoryId: string;
  projectId: string | null;
  amount: number;
  status: TransactionStatus;
  occurredOn: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBudget {
  id: string;
  userId: string;
  scope: FinanceScope;
  categoryId: string;
  year: number;
  month: number;
  limitAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  goalType: SavingsGoalType;
  targetAmount: number;
  targetDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsContribution {
  id: string;
  userId: string;
  savingsGoalId: string;
  amount: number;
  contributedOn: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvestmentOrFunding {
  id: string;
  userId: string;
  entryType: InvestmentEntryType;
  projectId: string | null;
  name: string;
  allocationCategory: string;
  amount: number;
  allocatedOn: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  lifeAreaId: string | null;
  entryDate: string;
  entryType: JournalEntryType;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyReview {
  id: string;
  userId: string;
  year: number;
  month: number;
  reflectionNotes: string;
  challengesAndLessons: string;
  achievementsNotes: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'task_reminder'
  | 'deadline_alert'
  | 'habit_reminder'
  | 'prayer_reminder'
  | 'weekly_review'
  | 'monthly_planning'
  | 'milestone_alert';

export interface NotificationPreferences {
  userId: string;
  taskReminders: boolean;
  deadlineAlerts: boolean;
  habitReminders: boolean;
  prayerReminders: boolean;
  weeklyReviewReminder: boolean;
  monthlyPlanningReminder: boolean;
  milestoneAlerts: boolean;
  channels: {
    inApp: boolean;
    email: boolean;
    webPush: boolean;
  };
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  channel: 'in_app' | 'email' | 'web_push';
  scheduledFor: string;
  deliveredAt: string | null;
  readAt: string | null;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
  updatedAt: string;
}
