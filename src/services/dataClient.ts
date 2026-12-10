import { activeDataMode } from '@/lib/supabase';
import type {
  AnnualGoal,
  AppNotification,
  CalendarEvent,
  CalendarEventType,
  FinanceCategory,
  FinanceScope,
  GoalStatus,
  Habit,
  HabitFrequency,
  HabitLog,
  InvestmentEntryType,
  InvestmentOrFunding,
  JournalEntry,
  JournalEntryType,
  LifeArea,
  Milestone,
  MonthlyBudget,
  MonthlyGoal,
  MonthlyReview,
  NotificationPreferences,
  NotificationType,
  Priority,
  Project,
  ProjectCategory,
  ProjectStatus,
  SavingsContribution,
  SavingsGoal,
  SavingsGoalType,
  Task,
  TaskStatus,
  Transaction,
  TransactionStatus,
  TransactionType,
  UserProfile,
  UserSession,
} from '@/types/domain';
import { localDataAdapter } from './adapters/localAdapter';
import { supabaseDataAdapter } from './adapters/supabaseAdapter';

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface CreateLifeAreaInput {
  name: string;
  description: string;
}

export interface UpdateLifeAreaInput {
  name?: string;
  description?: string;
  isActive?: boolean;
  sortOrder?: number;
}

export interface UpdateProfileInput {
  displayName?: string;
  welcomeMessage?: string;
  currencyCode?: string;
  timezone?: string;
  defaultPlanningYear?: number;
  defaultPlanningMonth?: number;
}

export interface CreateAnnualGoalInput {
  lifeAreaId: string;
  year: number;
  title: string;
  description: string;
  successCriteria: string;
  targetDate: string | null;
  priority: Priority;
  status?: GoalStatus;
}

export interface UpdateAnnualGoalInput {
  lifeAreaId?: string;
  year?: number;
  title?: string;
  description?: string;
  successCriteria?: string;
  targetDate?: string | null;
  priority?: Priority;
  status?: GoalStatus;
}

export interface CreateMonthlyGoalInput {
  annualGoalId: string | null;
  lifeAreaId: string;
  year: number;
  month: number;
  title: string;
  description: string;
  deadline: string | null;
  priority: Priority;
  status?: GoalStatus;
}

export interface UpdateMonthlyGoalInput {
  annualGoalId?: string | null;
  lifeAreaId?: string;
  year?: number;
  month?: number;
  title?: string;
  description?: string;
  deadline?: string | null;
  priority?: Priority;
  status?: GoalStatus;
}

export interface CreateMilestoneInput {
  annualGoalId?: string | null;
  projectId?: string | null;
  title: string;
  targetDate: string | null;
}

export interface UpdateMilestoneInput {
  title?: string;
  targetDate?: string | null;
  isCompleted?: boolean;
  sortOrder?: number;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  lifeAreaId: string;
  projectId: string | null;
  annualGoalId: string | null;
  monthlyGoalId: string | null;
  startDate: string | null;
  dueDate: string | null;
  plannedWeekStart?: string | null;
  priority: Priority;
  status?: TaskStatus;
  estimatedMinutes: number | null;
  notes: string;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  lifeAreaId?: string;
  projectId?: string | null;
  annualGoalId?: string | null;
  monthlyGoalId?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  plannedWeekStart?: string | null;
  priority?: Priority;
  status?: TaskStatus;
  estimatedMinutes?: number | null;
  notes?: string;
}

export interface CarryForwardTaskInput {
  dueDate: string | null;
  plannedWeekStart?: string | null;
}

export interface CreateCalendarEventInput {
  lifeAreaId: string | null;
  projectId: string | null;
  title: string;
  description: string;
  eventType: CalendarEventType;
  startAt: string;
  endAt: string | null;
  isAllDay: boolean;
  recurrenceRule: string | null;
}

export interface UpdateCalendarEventInput {
  lifeAreaId?: string | null;
  projectId?: string | null;
  title?: string;
  description?: string;
  eventType?: CalendarEventType;
  startAt?: string;
  endAt?: string | null;
  isAllDay?: boolean;
  recurrenceRule?: string | null;
}

export interface CreateProjectInput {
  lifeAreaId: string | null;
  name: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  startDate: string | null;
  targetCompletionDate: string | null;
  notes: string;
}

export interface UpdateProjectInput {
  lifeAreaId?: string | null;
  name?: string;
  description?: string;
  category?: ProjectCategory;
  status?: ProjectStatus;
  startDate?: string | null;
  targetCompletionDate?: string | null;
  notes?: string;
}

export interface CreateHabitInput {
  lifeAreaId: string;
  title: string;
  description: string;
  frequencyType: HabitFrequency;
  selectedDays: number[];
  targetPerWeek: number | null;
}

export interface UpdateHabitInput {
  lifeAreaId?: string;
  title?: string;
  description?: string;
  frequencyType?: HabitFrequency;
  selectedDays?: number[];
  targetPerWeek?: number | null;
  isArchived?: boolean;
}

export interface CreateFinanceCategoryInput {
  name: string;
  kind: TransactionType;
  scope: FinanceScope;
}

export interface CreateTransactionInput {
  scope: FinanceScope;
  type: TransactionType;
  categoryId: string;
  projectId: string | null;
  amount: number;
  status: TransactionStatus;
  occurredOn: string;
  description: string;
}

export interface UpdateTransactionInput {
  scope?: FinanceScope;
  type?: TransactionType;
  categoryId?: string;
  projectId?: string | null;
  amount?: number;
  status?: TransactionStatus;
  occurredOn?: string;
  description?: string;
}

export interface UpsertMonthlyBudgetInput {
  scope: FinanceScope;
  categoryId: string;
  year: number;
  month: number;
  limitAmount: number;
}

export interface CreateSavingsGoalInput {
  name: string;
  goalType: SavingsGoalType;
  targetAmount: number;
  targetDate: string | null;
}

export interface CreateSavingsContributionInput {
  savingsGoalId: string;
  amount: number;
  contributedOn: string;
  notes: string;
}

export interface CreateInvestmentOrFundingInput {
  entryType: InvestmentEntryType;
  projectId: string | null;
  name: string;
  allocationCategory: string;
  amount: number;
  allocatedOn: string;
  notes: string;
}

export interface CreateJournalEntryInput {
  lifeAreaId: string | null;
  entryDate: string;
  entryType: JournalEntryType;
  title: string;
  content: string;
}

export interface UpdateJournalEntryInput {
  lifeAreaId?: string | null;
  entryDate?: string;
  entryType?: JournalEntryType;
  title?: string;
  content?: string;
}

export interface UpsertMonthlyReviewInput {
  year: number;
  month: number;
  reflectionNotes: string;
  challengesAndLessons: string;
  achievementsNotes: string;
}

export interface UpdateNotificationPreferencesInput {
  taskReminders?: boolean;
  deadlineAlerts?: boolean;
  habitReminders?: boolean;
  prayerReminders?: boolean;
  weeklyReviewReminder?: boolean;
  monthlyPlanningReminder?: boolean;
  milestoneAlerts?: boolean;
  channels?: {
    inApp: boolean;
    email: boolean;
    webPush: boolean;
  };
}

export interface CreateNotificationInput {
  type: NotificationType;
  title: string;
  body: string;
  scheduledFor: string;
  entityType?: string | null;
  entityId?: string | null;
}

export interface DashboardSummary {
  lifeAreasCount: number;
  projectsCount: number;
  habitsCount: number;
  tasksCount: number;
  annualGoalsCount: number;
  monthlyGoalsCount: number;
  annualGoals: AnnualGoal[];
  monthlyGoals: MonthlyGoal[];
  projects: Project[];
  habits: Habit[];
  habitLogs: HabitLog[];
  tasks: Task[];
  calendarEvents: CalendarEvent[];
}

export interface DataAdapter {
  mode: 'local' | 'supabase';
  getSession(): Promise<UserSession | null>;
  signUp(input: SignUpInput): Promise<UserSession>;
  signIn(input: SignInInput): Promise<UserSession>;
  signOut(): Promise<void>;

  getProfile(userId: string): Promise<UserProfile>;
  updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile>;

  applyStarterTemplate(userId: string): Promise<UserProfile>;
  startBlankWorkspace(userId: string): Promise<UserProfile>;

  listLifeAreas(userId: string): Promise<LifeArea[]>;
  createLifeArea(userId: string, input: CreateLifeAreaInput): Promise<LifeArea>;
  updateLifeArea(userId: string, id: string, input: UpdateLifeAreaInput): Promise<LifeArea>;
  deleteLifeArea(userId: string, id: string): Promise<void>;

  listAnnualGoals(userId: string, year?: number): Promise<AnnualGoal[]>;
  createAnnualGoal(userId: string, input: CreateAnnualGoalInput): Promise<AnnualGoal>;
  updateAnnualGoal(userId: string, id: string, input: UpdateAnnualGoalInput): Promise<AnnualGoal>;
  deleteAnnualGoal(userId: string, id: string): Promise<void>;

  listMonthlyGoals(userId: string, filter?: { year?: number; month?: number }): Promise<MonthlyGoal[]>;
  createMonthlyGoal(userId: string, input: CreateMonthlyGoalInput): Promise<MonthlyGoal>;
  updateMonthlyGoal(userId: string, id: string, input: UpdateMonthlyGoalInput): Promise<MonthlyGoal>;
  deleteMonthlyGoal(userId: string, id: string): Promise<void>;

  listMilestones(userId: string, filter?: { annualGoalId?: string; projectId?: string }): Promise<Milestone[]>;
  createMilestone(userId: string, input: CreateMilestoneInput): Promise<Milestone>;
  updateMilestone(userId: string, id: string, input: UpdateMilestoneInput): Promise<Milestone>;
  deleteMilestone(userId: string, id: string): Promise<void>;

  listProjects(userId: string): Promise<Project[]>;
  createProject(userId: string, input: CreateProjectInput): Promise<Project>;
  updateProject(userId: string, id: string, input: UpdateProjectInput): Promise<Project>;
  deleteProject(userId: string, id: string): Promise<void>;

  listTasks(userId: string): Promise<Task[]>;
  createTask(userId: string, input: CreateTaskInput): Promise<Task>;
  updateTask(userId: string, id: string, input: UpdateTaskInput): Promise<Task>;
  carryForwardTask(userId: string, id: string, input: CarryForwardTaskInput): Promise<Task>;
  deleteTask(userId: string, id: string): Promise<void>;

  listCalendarEvents(userId: string): Promise<CalendarEvent[]>;
  createCalendarEvent(userId: string, input: CreateCalendarEventInput): Promise<CalendarEvent>;
  updateCalendarEvent(userId: string, id: string, input: UpdateCalendarEventInput): Promise<CalendarEvent>;
  deleteCalendarEvent(userId: string, id: string): Promise<void>;

  listHabits(userId: string): Promise<Habit[]>;
  createHabit(userId: string, input: CreateHabitInput): Promise<Habit>;
  updateHabit(userId: string, id: string, input: UpdateHabitInput): Promise<Habit>;
  deleteHabit(userId: string, id: string): Promise<void>;
  listHabitLogs(userId: string): Promise<HabitLog[]>;
  toggleHabitLog(userId: string, habitId: string, logDate: string): Promise<HabitLog | null>;

  listFinanceCategories(userId: string): Promise<FinanceCategory[]>;
  createFinanceCategory(userId: string, input: CreateFinanceCategoryInput): Promise<FinanceCategory>;
  deleteFinanceCategory(userId: string, id: string): Promise<void>;

  listTransactions(userId: string): Promise<Transaction[]>;
  createTransaction(userId: string, input: CreateTransactionInput): Promise<Transaction>;
  updateTransaction(userId: string, id: string, input: UpdateTransactionInput): Promise<Transaction>;
  deleteTransaction(userId: string, id: string): Promise<void>;

  listMonthlyBudgets(userId: string, filter?: { year?: number; month?: number }): Promise<MonthlyBudget[]>;
  upsertMonthlyBudget(userId: string, input: UpsertMonthlyBudgetInput): Promise<MonthlyBudget>;
  deleteMonthlyBudget(userId: string, id: string): Promise<void>;

  listSavingsGoals(userId: string): Promise<SavingsGoal[]>;
  createSavingsGoal(userId: string, input: CreateSavingsGoalInput): Promise<SavingsGoal>;
  deleteSavingsGoal(userId: string, id: string): Promise<void>;

  listSavingsContributions(userId: string): Promise<SavingsContribution[]>;
  createSavingsContribution(userId: string, input: CreateSavingsContributionInput): Promise<SavingsContribution>;

  listInvestmentsAndFunding(userId: string): Promise<InvestmentOrFunding[]>;
  createInvestmentOrFunding(userId: string, input: CreateInvestmentOrFundingInput): Promise<InvestmentOrFunding>;
  deleteInvestmentOrFunding(userId: string, id: string): Promise<void>;

  listJournalEntries(userId: string): Promise<JournalEntry[]>;
  createJournalEntry(userId: string, input: CreateJournalEntryInput): Promise<JournalEntry>;
  updateJournalEntry(userId: string, id: string, input: UpdateJournalEntryInput): Promise<JournalEntry>;
  deleteJournalEntry(userId: string, id: string): Promise<void>;

  getMonthlyReview(userId: string, year: number, month: number): Promise<MonthlyReview | null>;
  upsertMonthlyReview(userId: string, input: UpsertMonthlyReviewInput): Promise<MonthlyReview>;

  getNotificationPreferences(userId: string): Promise<NotificationPreferences>;
  updateNotificationPreferences(
    userId: string,
    input: UpdateNotificationPreferencesInput,
  ): Promise<NotificationPreferences>;
  listNotifications(userId: string): Promise<AppNotification[]>;
  createNotification(userId: string, input: CreateNotificationInput): Promise<AppNotification>;
  markNotificationRead(userId: string, id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
  deleteNotification(userId: string, id: string): Promise<void>;

  getDashboardSummary(userId: string): Promise<DashboardSummary>;
}

/**
 * Unified repository entry point. Automatically uses Supabase when configured,
 * or falls back to credential-free local persistence during development.
 */
export const dataClient: DataAdapter =
  activeDataMode === 'supabase' ? supabaseDataAdapter : localDataAdapter;
