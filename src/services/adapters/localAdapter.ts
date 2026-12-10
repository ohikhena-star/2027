import {
  STARTER_FINANCE_CATEGORIES,
  STARTER_HABITS,
  STARTER_LEARNING_TASKS,
  STARTER_LIFE_AREAS,
  STARTER_PROJECTS,
} from '@/config/starterTemplate';
import { DEFAULT_CURRENCY_CODE } from '@/config/currencies';
import type {
  CarryForwardTaskInput,
  CreateAnnualGoalInput,
  CreateCalendarEventInput,
  CreateFinanceCategoryInput,
  CreateHabitInput,
  CreateInvestmentOrFundingInput,
  CreateJournalEntryInput,
  CreateLifeAreaInput,
  CreateMilestoneInput,
  CreateMonthlyGoalInput,
  CreateNotificationInput,
  CreateProjectInput,
  CreateSavingsContributionInput,
  CreateSavingsGoalInput,
  CreateTaskInput,
  CreateTransactionInput,
  DashboardSummary,
  DataAdapter,
  SignInInput,
  SignUpInput,
  UpdateAnnualGoalInput,
  UpdateCalendarEventInput,
  UpdateHabitInput,
  UpdateJournalEntryInput,
  UpdateLifeAreaInput,
  UpdateMilestoneInput,
  UpdateMonthlyGoalInput,
  UpdateNotificationPreferencesInput,
  UpdateProfileInput,
  UpdateProjectInput,
  UpdateTaskInput,
  UpdateTransactionInput,
  UpsertMonthlyBudgetInput,
  UpsertMonthlyReviewInput,
} from '@/services/dataClient';
import type {
  AnnualGoal,
  AppNotification,
  CalendarEvent,
  FinanceCategory,
  Habit,
  HabitLog,
  InvestmentOrFunding,
  JournalEntry,
  LifeArea,
  Milestone,
  MonthlyBudget,
  MonthlyGoal,
  MonthlyReview,
  NotificationPreferences,
  Project,
  SavingsContribution,
  SavingsGoal,
  Task,
  Transaction,
  UserProfile,
  UserSession,
} from '@/types/domain';

const STORAGE_KEY = 'app_2027_local_store_v1';

interface LocalAccountRecord {
  id: string;
  email: string;
  password: string;
  displayName: string;
}

interface LocalDatabase {
  currentUserId: string | null;
  accounts: LocalAccountRecord[];
  profiles: UserProfile[];
  lifeAreas: LifeArea[];
  annualGoals: AnnualGoal[];
  monthlyGoals: MonthlyGoal[];
  milestones: Milestone[];
  projects: Project[];
  habits: Habit[];
  habitLogs: HabitLog[];
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  financeCategories: FinanceCategory[];
  transactions: Transaction[];
  monthlyBudgets: MonthlyBudget[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
  investmentsAndFunding: InvestmentOrFunding[];
  journalEntries: JournalEntry[];
  monthlyReviews: MonthlyReview[];
  notificationPreferences: NotificationPreferences[];
  notifications: AppNotification[];
}

function emptyDb(): LocalDatabase {
  return {
    currentUserId: null,
    accounts: [],
    profiles: [],
    lifeAreas: [],
    annualGoals: [],
    monthlyGoals: [],
    milestones: [],
    projects: [],
    habits: [],
    habitLogs: [],
    tasks: [],
    calendarEvents: [],
    financeCategories: [],
    transactions: [],
    monthlyBudgets: [],
    savingsGoals: [],
    savingsContributions: [],
    investmentsAndFunding: [],
    journalEntries: [],
    monthlyReviews: [],
    notificationPreferences: [],
    notifications: [],
  };
}

function readDb(): LocalDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyDb();
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      currentUserId: parsed.currentUserId ?? null,
      accounts: parsed.accounts ?? [],
      profiles: parsed.profiles ?? [],
      lifeAreas: parsed.lifeAreas ?? [],
      annualGoals: parsed.annualGoals ?? [],
      monthlyGoals: parsed.monthlyGoals ?? [],
      milestones: parsed.milestones ?? [],
      projects: parsed.projects ?? [],
      habits: parsed.habits ?? [],
      habitLogs: parsed.habitLogs ?? [],
      tasks: parsed.tasks ?? [],
      calendarEvents: parsed.calendarEvents ?? [],
      financeCategories: parsed.financeCategories ?? [],
      transactions: parsed.transactions ?? [],
      monthlyBudgets: parsed.monthlyBudgets ?? [],
      savingsGoals: parsed.savingsGoals ?? [],
      savingsContributions: parsed.savingsContributions ?? [],
      investmentsAndFunding: parsed.investmentsAndFunding ?? [],
      journalEntries: parsed.journalEntries ?? [],
      monthlyReviews: parsed.monthlyReviews ?? [],
      notificationPreferences: parsed.notificationPreferences ?? [],
      notifications: parsed.notifications ?? [],
    };
  } catch {
    return emptyDb();
  }
}

function writeDb(db: LocalDatabase): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'area';
}

function createDefaultProfile(account: LocalAccountRecord): UserProfile {
  const now = new Date().toISOString();
  return {
    id: account.id,
    email: account.email,
    displayName: account.displayName,
    welcomeMessage: 'Intentional steps, meaningful progress.',
    currencyCode: DEFAULT_CURRENCY_CODE,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos',
    defaultPlanningYear: 2027,
    defaultPlanningMonth: 1,
    onboardingCompleted: false,
    starterTemplateApplied: false,
    createdAt: now,
    updatedAt: now,
  };
}

export const localDataAdapter: DataAdapter = {
  mode: 'local',

  async getSession(): Promise<UserSession | null> {
    const db = readDb();
    if (!db.currentUserId) return null;
    const account = db.accounts.find((a) => a.id === db.currentUserId);
    if (!account) return null;
    return {
      id: account.id,
      email: account.email,
      displayName: account.displayName,
    };
  },

  async signUp({ email, password, displayName }: SignUpInput): Promise<UserSession> {
    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    if (db.accounts.some((a) => a.email === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const account: LocalAccountRecord = {
      id: crypto.randomUUID(),
      email: normalizedEmail,
      password,
      displayName: displayName.trim() || normalizedEmail.split('@')[0],
    };

    db.accounts.push(account);
    db.profiles.push(createDefaultProfile(account));
    db.currentUserId = account.id;
    writeDb(db);

    return {
      id: account.id,
      email: account.email,
      displayName: account.displayName,
    };
  },

  async signIn({ email, password }: SignInInput): Promise<UserSession> {
    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    const account = db.accounts.find((a) => a.email === normalizedEmail && a.password === password);
    if (!account) {
      throw new Error('Invalid email or password.');
    }
    db.currentUserId = account.id;
    writeDb(db);
    return {
      id: account.id,
      email: account.email,
      displayName: account.displayName,
    };
  },

  async signOut(): Promise<void> {
    const db = readDb();
    db.currentUserId = null;
    writeDb(db);
  },

  async getProfile(userId: string): Promise<UserProfile> {
    const db = readDb();
    const profile = db.profiles.find((p) => p.id === userId);
    if (!profile) {
      const account = db.accounts.find((a) => a.id === userId);
      if (!account) throw new Error('Profile not found.');
      const created = createDefaultProfile(account);
      db.profiles.push(created);
      writeDb(db);
      return created;
    }
    return profile;
  },

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    const db = readDb();
    const index = db.profiles.findIndex((p) => p.id === userId);
    if (index === -1) throw new Error('Profile not found.');

    const updated: UserProfile = {
      ...db.profiles[index],
      ...input,
      updatedAt: new Date().toISOString(),
    };
    db.profiles[index] = updated;

    if (input.displayName) {
      const acctIndex = db.accounts.findIndex((a) => a.id === userId);
      if (acctIndex !== -1) {
        db.accounts[acctIndex].displayName = input.displayName;
      }
    }

    writeDb(db);
    return updated;
  },

  async applyStarterTemplate(userId: string): Promise<UserProfile> {
    const db = readDb();
    const profileIndex = db.profiles.findIndex((p) => p.id === userId);
    if (profileIndex === -1) throw new Error('Profile not found.');

    const now = new Date().toISOString();

    // Seed life areas if user doesn't already have matching slugs
    const existingSlugs = new Set(
      db.lifeAreas.filter((la) => la.userId === userId).map((la) => la.slug),
    );

    const userAreas: LifeArea[] = db.lifeAreas.filter((la) => la.userId === userId);

    for (const templateArea of STARTER_LIFE_AREAS) {
      if (!existingSlugs.has(templateArea.slug)) {
        const created: LifeArea = {
          id: crypto.randomUUID(),
          userId,
          name: templateArea.name,
          slug: templateArea.slug,
          description: templateArea.description,
          sortOrder: templateArea.sortOrder,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        };
        db.lifeAreas.push(created);
        userAreas.push(created);
      }
    }

    const areaBySlug = new Map(userAreas.map((a) => [a.slug, a.id]));

    if (!db.profiles[profileIndex].starterTemplateApplied) {
      for (const proj of STARTER_PROJECTS) {
        db.projects.push({
          id: crypto.randomUUID(),
          userId,
          lifeAreaId: areaBySlug.get(proj.lifeAreaSlug) ?? null,
          name: proj.name,
          description: proj.description,
          category: proj.category,
          status: proj.status,
          startDate: '2027-01-01',
          targetCompletionDate: null,
          notes: proj.notes,
          createdAt: now,
          updatedAt: now,
        });
      }

      for (const habit of STARTER_HABITS) {
        const lifeAreaId = areaBySlug.get(habit.lifeAreaSlug) ?? userAreas[0]?.id;
        if (lifeAreaId) {
          db.habits.push({
            id: crypto.randomUUID(),
            userId,
            lifeAreaId,
            title: habit.title,
            description: habit.description,
            frequencyType: habit.frequencyType,
            selectedDays: habit.selectedDays,
            targetPerWeek: habit.frequencyType === 'daily' ? 7 : habit.selectedDays.length,
            isArchived: false,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      for (const task of STARTER_LEARNING_TASKS) {
        const lifeAreaId = areaBySlug.get(task.lifeAreaSlug) ?? userAreas[0]?.id;
        if (lifeAreaId) {
          db.tasks.push({
            id: crypto.randomUUID(),
            userId,
            title: task.title,
            description: task.description,
            lifeAreaId,
            projectId: null,
            annualGoalId: null,
            monthlyGoalId: null,
            startDate: '2027-01-01',
            dueDate: task.dueDate,
            plannedWeekStart: null,
            priority: task.priority,
            status: 'not_started',
            estimatedMinutes: null,
            notes: task.notes,
            originalDueDate: task.dueDate,
            carryForwardCount: 0,
            lastCarriedAt: null,
            completedAt: null,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      for (const cat of STARTER_FINANCE_CATEGORIES) {
        db.financeCategories.push({
          id: crypto.randomUUID(),
          userId,
          name: cat.name,
          kind: cat.kind,
          scope: cat.scope,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    const updatedProfile: UserProfile = {
      ...db.profiles[profileIndex],
      onboardingCompleted: true,
      starterTemplateApplied: true,
      updatedAt: now,
    };
    db.profiles[profileIndex] = updatedProfile;
    writeDb(db);
    return updatedProfile;
  },

  async startBlankWorkspace(userId: string): Promise<UserProfile> {
    const db = readDb();
    const index = db.profiles.findIndex((p) => p.id === userId);
    if (index === -1) throw new Error('Profile not found.');

    const updated: UserProfile = {
      ...db.profiles[index],
      onboardingCompleted: true,
      updatedAt: new Date().toISOString(),
    };
    db.profiles[index] = updated;
    writeDb(db);
    return updated;
  },

  async listLifeAreas(userId: string): Promise<LifeArea[]> {
    const db = readDb();
    return db.lifeAreas
      .filter((la) => la.userId === userId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  },

  async createLifeArea(userId: string, input: CreateLifeAreaInput): Promise<LifeArea> {
    const db = readDb();
    const userAreas = db.lifeAreas.filter((la) => la.userId === userId);
    const baseSlug = slugify(input.name);
    let uniqueSlug = baseSlug;
    let suffix = 2;
    while (userAreas.some((a) => a.slug === uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${suffix++}`;
    }

    const now = new Date().toISOString();
    const area: LifeArea = {
      id: crypto.randomUUID(),
      userId,
      name: input.name.trim(),
      slug: uniqueSlug,
      description: input.description.trim(),
      sortOrder: userAreas.length + 1,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    db.lifeAreas.push(area);
    writeDb(db);
    return area;
  },

  async updateLifeArea(userId: string, id: string, input: UpdateLifeAreaInput): Promise<LifeArea> {
    const db = readDb();
    const index = db.lifeAreas.findIndex((la) => la.id === id && la.userId === userId);
    if (index === -1) throw new Error('Life area not found.');

    const existing = db.lifeAreas[index];
    const updated: LifeArea = {
      ...existing,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      isActive: input.isActive !== undefined ? input.isActive : existing.isActive,
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : existing.sortOrder,
      updatedAt: new Date().toISOString(),
    };
    db.lifeAreas[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteLifeArea(userId: string, id: string): Promise<void> {
    const db = readDb();
    const hasLinkedTasks = db.tasks.some((t) => t.userId === userId && t.lifeAreaId === id);
    const hasLinkedHabits = db.habits.some((h) => h.userId === userId && h.lifeAreaId === id);
    const hasLinkedGoals =
      db.annualGoals.some((g) => g.userId === userId && g.lifeAreaId === id) ||
      db.monthlyGoals.some((g) => g.userId === userId && g.lifeAreaId === id);
    if (hasLinkedTasks || hasLinkedHabits || hasLinkedGoals) {
      throw new Error(
        'This life area is linked to existing goals, tasks, or habits. Archive it instead or reassign those items first.',
      );
    }
    db.lifeAreas = db.lifeAreas.filter((la) => !(la.id === id && la.userId === userId));
    writeDb(db);
  },

  async listAnnualGoals(userId: string, year?: number): Promise<AnnualGoal[]> {
    const db = readDb();
    return db.annualGoals
      .filter((g) => g.userId === userId && (year === undefined || g.year === year))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async createAnnualGoal(userId: string, input: CreateAnnualGoalInput): Promise<AnnualGoal> {
    const db = readDb();
    const now = new Date().toISOString();
    const goal: AnnualGoal = {
      id: crypto.randomUUID(),
      userId,
      lifeAreaId: input.lifeAreaId,
      year: input.year,
      title: input.title.trim(),
      description: input.description.trim(),
      successCriteria: input.successCriteria.trim(),
      targetDate: input.targetDate,
      priority: input.priority,
      status: input.status ?? 'not_started',
      createdAt: now,
      updatedAt: now,
    };
    db.annualGoals.push(goal);
    writeDb(db);
    return goal;
  },

  async updateAnnualGoal(userId: string, id: string, input: UpdateAnnualGoalInput): Promise<AnnualGoal> {
    const db = readDb();
    const index = db.annualGoals.findIndex((g) => g.id === id && g.userId === userId);
    if (index === -1) throw new Error('Annual goal not found.');

    const existing = db.annualGoals[index];
    const updated: AnnualGoal = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      successCriteria:
        input.successCriteria !== undefined ? input.successCriteria.trim() : existing.successCriteria,
      updatedAt: new Date().toISOString(),
    };
    db.annualGoals[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteAnnualGoal(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.annualGoals = db.annualGoals.filter((g) => !(g.id === id && g.userId === userId));
    db.milestones = db.milestones.filter((m) => !(m.annualGoalId === id && m.userId === userId));
    db.monthlyGoals = db.monthlyGoals.map((mg) =>
      mg.userId === userId && mg.annualGoalId === id ? { ...mg, annualGoalId: null } : mg,
    );
    writeDb(db);
  },

  async listMonthlyGoals(userId: string, filter?: { year?: number; month?: number }): Promise<MonthlyGoal[]> {
    const db = readDb();
    return db.monthlyGoals
      .filter(
        (g) =>
          g.userId === userId &&
          (filter?.year === undefined || g.year === filter.year) &&
          (filter?.month === undefined || g.month === filter.month),
      )
      .sort((a, b) => a.year - b.year || a.month - b.month || a.createdAt.localeCompare(b.createdAt));
  },

  async createMonthlyGoal(userId: string, input: CreateMonthlyGoalInput): Promise<MonthlyGoal> {
    const db = readDb();
    const now = new Date().toISOString();
    const goal: MonthlyGoal = {
      id: crypto.randomUUID(),
      userId,
      annualGoalId: input.annualGoalId,
      lifeAreaId: input.lifeAreaId,
      year: input.year,
      month: input.month,
      title: input.title.trim(),
      description: input.description.trim(),
      deadline: input.deadline,
      priority: input.priority,
      status: input.status ?? 'not_started',
      createdAt: now,
      updatedAt: now,
    };
    db.monthlyGoals.push(goal);
    writeDb(db);
    return goal;
  },

  async updateMonthlyGoal(userId: string, id: string, input: UpdateMonthlyGoalInput): Promise<MonthlyGoal> {
    const db = readDb();
    const index = db.monthlyGoals.findIndex((g) => g.id === id && g.userId === userId);
    if (index === -1) throw new Error('Monthly goal not found.');

    const existing = db.monthlyGoals[index];
    const updated: MonthlyGoal = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      updatedAt: new Date().toISOString(),
    };
    db.monthlyGoals[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteMonthlyGoal(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.monthlyGoals = db.monthlyGoals.filter((g) => !(g.id === id && g.userId === userId));
    writeDb(db);
  },

  async listMilestones(
    userId: string,
    filter?: { annualGoalId?: string; projectId?: string },
  ): Promise<Milestone[]> {
    const db = readDb();
    return db.milestones
      .filter(
        (m) =>
          m.userId === userId &&
          (filter?.annualGoalId === undefined || m.annualGoalId === filter.annualGoalId) &&
          (filter?.projectId === undefined || m.projectId === filter.projectId),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt));
  },

  async createMilestone(userId: string, input: CreateMilestoneInput): Promise<Milestone> {
    const db = readDb();
    const now = new Date().toISOString();
    const siblingCount = db.milestones.filter(
      (m) =>
        m.userId === userId &&
        ((input.annualGoalId && m.annualGoalId === input.annualGoalId) ||
          (input.projectId && m.projectId === input.projectId)),
    ).length;

    const milestone: Milestone = {
      id: crypto.randomUUID(),
      userId,
      annualGoalId: input.annualGoalId ?? null,
      projectId: input.projectId ?? null,
      title: input.title.trim(),
      targetDate: input.targetDate,
      isCompleted: false,
      completedAt: null,
      sortOrder: siblingCount + 1,
      createdAt: now,
      updatedAt: now,
    };
    db.milestones.push(milestone);
    writeDb(db);
    return milestone;
  },

  async updateMilestone(userId: string, id: string, input: UpdateMilestoneInput): Promise<Milestone> {
    const db = readDb();
    const index = db.milestones.findIndex((m) => m.id === id && m.userId === userId);
    if (index === -1) throw new Error('Milestone not found.');

    const existing = db.milestones[index];
    const now = new Date().toISOString();
    const nextCompleted = input.isCompleted !== undefined ? input.isCompleted : existing.isCompleted;
    const updated: Milestone = {
      ...existing,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      targetDate: input.targetDate !== undefined ? input.targetDate : existing.targetDate,
      isCompleted: nextCompleted,
      completedAt:
        input.isCompleted !== undefined ? (nextCompleted ? now : null) : existing.completedAt,
      sortOrder: input.sortOrder !== undefined ? input.sortOrder : existing.sortOrder,
      updatedAt: now,
    };
    db.milestones[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteMilestone(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.milestones = db.milestones.filter((m) => !(m.id === id && m.userId === userId));
    writeDb(db);
  },

  async listProjects(userId: string): Promise<Project[]> {
    const db = readDb();
    return db.projects
      .filter((p) => p.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async createProject(userId: string, input: CreateProjectInput): Promise<Project> {
    const db = readDb();
    const now = new Date().toISOString();
    const project: Project = {
      id: crypto.randomUUID(),
      userId,
      lifeAreaId: input.lifeAreaId,
      name: input.name.trim(),
      description: input.description.trim(),
      category: input.category,
      status: input.status,
      startDate: input.startDate,
      targetCompletionDate: input.targetCompletionDate,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.projects.push(project);
    writeDb(db);
    return project;
  },

  async updateProject(userId: string, id: string, input: UpdateProjectInput): Promise<Project> {
    const db = readDb();
    const index = db.projects.findIndex((p) => p.id === id && p.userId === userId);
    if (index === -1) throw new Error('Project not found.');

    const existing = db.projects[index];
    const updated: Project = {
      ...existing,
      ...input,
      name: input.name !== undefined ? input.name.trim() : existing.name,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      notes: input.notes !== undefined ? input.notes : existing.notes,
      updatedAt: new Date().toISOString(),
    };
    db.projects[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteProject(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.projects = db.projects.filter((p) => !(p.id === id && p.userId === userId));
    db.milestones = db.milestones.filter((m) => !(m.projectId === id && m.userId === userId));
    db.tasks = db.tasks.map((t) =>
      t.userId === userId && t.projectId === id ? { ...t, projectId: null } : t,
    );
    writeDb(db);
  },

  async listTasks(userId: string): Promise<Task[]> {
    const db = readDb();
    return db.tasks
      .filter((t) => t.userId === userId)
      .sort((a, b) => (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31'));
  },

  async createTask(userId: string, input: CreateTaskInput): Promise<Task> {
    const db = readDb();
    const now = new Date().toISOString();
    const status = input.status ?? 'not_started';
    const task: Task = {
      id: crypto.randomUUID(),
      userId,
      title: input.title.trim(),
      description: input.description.trim(),
      lifeAreaId: input.lifeAreaId,
      projectId: input.projectId,
      annualGoalId: input.annualGoalId,
      monthlyGoalId: input.monthlyGoalId,
      startDate: input.startDate,
      dueDate: input.dueDate,
      plannedWeekStart: input.plannedWeekStart ?? null,
      priority: input.priority,
      status,
      estimatedMinutes: input.estimatedMinutes,
      notes: input.notes.trim(),
      originalDueDate: input.dueDate,
      carryForwardCount: 0,
      lastCarriedAt: null,
      completedAt: status === 'completed' ? now : null,
      createdAt: now,
      updatedAt: now,
    };
    db.tasks.push(task);
    writeDb(db);
    return task;
  },

  async updateTask(userId: string, id: string, input: UpdateTaskInput): Promise<Task> {
    const db = readDb();
    const index = db.tasks.findIndex((t) => t.id === id && t.userId === userId);
    if (index === -1) throw new Error('Task not found.');

    const existing = db.tasks[index];
    const now = new Date().toISOString();
    const nextStatus = input.status ?? existing.status;
    const completedAt =
      input.status !== undefined
        ? nextStatus === 'completed'
          ? existing.completedAt ?? now
          : null
        : existing.completedAt;

    const updated: Task = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      notes: input.notes !== undefined ? input.notes.trim() : existing.notes,
      status: nextStatus,
      completedAt,
      updatedAt: now,
    };
    db.tasks[index] = updated;
    writeDb(db);
    return updated;
  },

  async carryForwardTask(userId: string, id: string, input: CarryForwardTaskInput): Promise<Task> {
    const db = readDb();
    const index = db.tasks.findIndex((t) => t.id === id && t.userId === userId);
    if (index === -1) throw new Error('Task not found.');

    const existing = db.tasks[index];
    const now = new Date().toISOString();
    const updated: Task = {
      ...existing,
      dueDate: input.dueDate,
      plannedWeekStart:
        input.plannedWeekStart !== undefined ? input.plannedWeekStart : existing.plannedWeekStart,
      originalDueDate: existing.originalDueDate ?? existing.dueDate,
      carryForwardCount: existing.carryForwardCount + 1,
      lastCarriedAt: now,
      updatedAt: now,
    };
    db.tasks[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteTask(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.tasks = db.tasks.filter((t) => !(t.id === id && t.userId === userId));
    writeDb(db);
  },

  async listCalendarEvents(userId: string): Promise<CalendarEvent[]> {
    const db = readDb();
    return db.calendarEvents
      .filter((e) => e.userId === userId)
      .sort((a, b) => a.startAt.localeCompare(b.startAt));
  },

  async createCalendarEvent(userId: string, input: CreateCalendarEventInput): Promise<CalendarEvent> {
    const db = readDb();
    const now = new Date().toISOString();
    const event: CalendarEvent = {
      id: crypto.randomUUID(),
      userId,
      lifeAreaId: input.lifeAreaId,
      projectId: input.projectId,
      title: input.title.trim(),
      description: input.description.trim(),
      eventType: input.eventType,
      startAt: input.startAt,
      endAt: input.endAt,
      isAllDay: input.isAllDay,
      recurrenceRule: input.recurrenceRule,
      createdAt: now,
      updatedAt: now,
    };
    db.calendarEvents.push(event);
    writeDb(db);
    return event;
  },

  async updateCalendarEvent(userId: string, id: string, input: UpdateCalendarEventInput): Promise<CalendarEvent> {
    const db = readDb();
    const index = db.calendarEvents.findIndex((e) => e.id === id && e.userId === userId);
    if (index === -1) throw new Error('Calendar event not found.');

    const existing = db.calendarEvents[index];
    const updated: CalendarEvent = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      updatedAt: new Date().toISOString(),
    };
    db.calendarEvents[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteCalendarEvent(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.calendarEvents = db.calendarEvents.filter((e) => !(e.id === id && e.userId === userId));
    writeDb(db);
  },

  async listHabits(userId: string): Promise<Habit[]> {
    const db = readDb();
    return db.habits
      .filter((h) => h.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async createHabit(userId: string, input: CreateHabitInput): Promise<Habit> {
    const db = readDb();
    const now = new Date().toISOString();
    const habit: Habit = {
      id: crypto.randomUUID(),
      userId,
      lifeAreaId: input.lifeAreaId,
      title: input.title.trim(),
      description: input.description.trim(),
      frequencyType: input.frequencyType,
      selectedDays: input.selectedDays,
      targetPerWeek: input.targetPerWeek,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    db.habits.push(habit);
    writeDb(db);
    return habit;
  },

  async updateHabit(userId: string, id: string, input: UpdateHabitInput): Promise<Habit> {
    const db = readDb();
    const index = db.habits.findIndex((h) => h.id === id && h.userId === userId);
    if (index === -1) throw new Error('Habit not found.');

    const existing = db.habits[index];
    const updated: Habit = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      updatedAt: new Date().toISOString(),
    };
    db.habits[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteHabit(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.habits = db.habits.filter((h) => !(h.id === id && h.userId === userId));
    db.habitLogs = db.habitLogs.filter((l) => !(l.habitId === id && l.userId === userId));
    writeDb(db);
  },

  async listHabitLogs(userId: string): Promise<HabitLog[]> {
    const db = readDb();
    return db.habitLogs
      .filter((l) => l.userId === userId)
      .sort((a, b) => b.logDate.localeCompare(a.logDate));
  },

  async toggleHabitLog(userId: string, habitId: string, logDate: string): Promise<HabitLog | null> {
    const db = readDb();
    const existingIndex = db.habitLogs.findIndex(
      (l) => l.userId === userId && l.habitId === habitId && l.logDate === logDate,
    );
    if (existingIndex !== -1) {
      db.habitLogs.splice(existingIndex, 1);
      writeDb(db);
      return null;
    }

    const now = new Date().toISOString();
    const created: HabitLog = {
      id: crypto.randomUUID(),
      userId,
      habitId,
      logDate,
      completed: true,
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    db.habitLogs.push(created);
    writeDb(db);
    return created;
  },

  async listFinanceCategories(userId: string): Promise<FinanceCategory[]> {
    const db = readDb();
    return db.financeCategories
      .filter((c) => c.userId === userId)
      .sort((a, b) => a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name));
  },

  async createFinanceCategory(userId: string, input: CreateFinanceCategoryInput): Promise<FinanceCategory> {
    const db = readDb();
    const now = new Date().toISOString();
    const category: FinanceCategory = {
      id: crypto.randomUUID(),
      userId,
      name: input.name.trim(),
      kind: input.kind,
      scope: input.scope,
      createdAt: now,
      updatedAt: now,
    };
    db.financeCategories.push(category);
    writeDb(db);
    return category;
  },

  async deleteFinanceCategory(userId: string, id: string): Promise<void> {
    const db = readDb();
    if (db.transactions.some((t) => t.userId === userId && t.categoryId === id)) {
      throw new Error('This category is used by existing transactions.');
    }
    db.financeCategories = db.financeCategories.filter((c) => !(c.id === id && c.userId === userId));
    db.monthlyBudgets = db.monthlyBudgets.filter((b) => !(b.categoryId === id && b.userId === userId));
    writeDb(db);
  },

  async listTransactions(userId: string): Promise<Transaction[]> {
    const db = readDb();
    return db.transactions
      .filter((t) => t.userId === userId)
      .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn));
  },

  async createTransaction(userId: string, input: CreateTransactionInput): Promise<Transaction> {
    const db = readDb();
    const now = new Date().toISOString();
    const tx: Transaction = {
      id: crypto.randomUUID(),
      userId,
      scope: input.scope,
      type: input.type,
      categoryId: input.categoryId,
      projectId: input.projectId,
      amount: input.amount,
      status: input.status,
      occurredOn: input.occurredOn,
      description: input.description.trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.transactions.push(tx);
    writeDb(db);
    return tx;
  },

  async updateTransaction(userId: string, id: string, input: UpdateTransactionInput): Promise<Transaction> {
    const db = readDb();
    const index = db.transactions.findIndex((t) => t.id === id && t.userId === userId);
    if (index === -1) throw new Error('Transaction not found.');
    const existing = db.transactions[index];
    const updated: Transaction = {
      ...existing,
      ...input,
      description: input.description !== undefined ? input.description.trim() : existing.description,
      updatedAt: new Date().toISOString(),
    };
    db.transactions[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteTransaction(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.transactions = db.transactions.filter((t) => !(t.id === id && t.userId === userId));
    writeDb(db);
  },

  async listMonthlyBudgets(
    userId: string,
    filter?: { year?: number; month?: number },
  ): Promise<MonthlyBudget[]> {
    const db = readDb();
    return db.monthlyBudgets.filter(
      (b) =>
        b.userId === userId &&
        (filter?.year === undefined || b.year === filter.year) &&
        (filter?.month === undefined || b.month === filter.month),
    );
  },

  async upsertMonthlyBudget(userId: string, input: UpsertMonthlyBudgetInput): Promise<MonthlyBudget> {
    const db = readDb();
    const now = new Date().toISOString();
    const existingIdx = db.monthlyBudgets.findIndex(
      (b) =>
        b.userId === userId &&
        b.scope === input.scope &&
        b.categoryId === input.categoryId &&
        b.year === input.year &&
        b.month === input.month,
    );
    if (existingIdx !== -1) {
      const updated: MonthlyBudget = {
        ...db.monthlyBudgets[existingIdx],
        limitAmount: input.limitAmount,
        updatedAt: now,
      };
      db.monthlyBudgets[existingIdx] = updated;
      writeDb(db);
      return updated;
    }

    const created: MonthlyBudget = {
      id: crypto.randomUUID(),
      userId,
      scope: input.scope,
      categoryId: input.categoryId,
      year: input.year,
      month: input.month,
      limitAmount: input.limitAmount,
      createdAt: now,
      updatedAt: now,
    };
    db.monthlyBudgets.push(created);
    writeDb(db);
    return created;
  },

  async deleteMonthlyBudget(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.monthlyBudgets = db.monthlyBudgets.filter((b) => !(b.id === id && b.userId === userId));
    writeDb(db);
  },

  async listSavingsGoals(userId: string): Promise<SavingsGoal[]> {
    const db = readDb();
    return db.savingsGoals
      .filter((g) => g.userId === userId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },

  async createSavingsGoal(userId: string, input: CreateSavingsGoalInput): Promise<SavingsGoal> {
    const db = readDb();
    const now = new Date().toISOString();
    const goal: SavingsGoal = {
      id: crypto.randomUUID(),
      userId,
      name: input.name.trim(),
      goalType: input.goalType,
      targetAmount: input.targetAmount,
      targetDate: input.targetDate,
      createdAt: now,
      updatedAt: now,
    };
    db.savingsGoals.push(goal);
    writeDb(db);
    return goal;
  },

  async deleteSavingsGoal(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.savingsGoals = db.savingsGoals.filter((g) => !(g.id === id && g.userId === userId));
    db.savingsContributions = db.savingsContributions.filter(
      (c) => !(c.savingsGoalId === id && c.userId === userId),
    );
    writeDb(db);
  },

  async listSavingsContributions(userId: string): Promise<SavingsContribution[]> {
    const db = readDb();
    return db.savingsContributions
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.contributedOn.localeCompare(a.contributedOn));
  },

  async createSavingsContribution(
    userId: string,
    input: CreateSavingsContributionInput,
  ): Promise<SavingsContribution> {
    const db = readDb();
    const now = new Date().toISOString();
    const entry: SavingsContribution = {
      id: crypto.randomUUID(),
      userId,
      savingsGoalId: input.savingsGoalId,
      amount: input.amount,
      contributedOn: input.contributedOn,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.savingsContributions.push(entry);
    writeDb(db);
    return entry;
  },

  async listInvestmentsAndFunding(userId: string): Promise<InvestmentOrFunding[]> {
    const db = readDb();
    return db.investmentsAndFunding
      .filter((i) => i.userId === userId)
      .sort((a, b) => b.allocatedOn.localeCompare(a.allocatedOn));
  },

  async createInvestmentOrFunding(
    userId: string,
    input: CreateInvestmentOrFundingInput,
  ): Promise<InvestmentOrFunding> {
    const db = readDb();
    const now = new Date().toISOString();
    const entry: InvestmentOrFunding = {
      id: crypto.randomUUID(),
      userId,
      entryType: input.entryType,
      projectId: input.projectId,
      name: input.name.trim(),
      allocationCategory: input.allocationCategory.trim(),
      amount: input.amount,
      allocatedOn: input.allocatedOn,
      notes: input.notes.trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.investmentsAndFunding.push(entry);
    writeDb(db);
    return entry;
  },

  async deleteInvestmentOrFunding(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.investmentsAndFunding = db.investmentsAndFunding.filter(
      (i) => !(i.id === id && i.userId === userId),
    );
    writeDb(db);
  },

  async listJournalEntries(userId: string): Promise<JournalEntry[]> {
    const db = readDb();
    return db.journalEntries
      .filter((e) => e.userId === userId)
      .sort((a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt));
  },

  async createJournalEntry(userId: string, input: CreateJournalEntryInput): Promise<JournalEntry> {
    const db = readDb();
    const now = new Date().toISOString();
    const entry: JournalEntry = {
      id: crypto.randomUUID(),
      userId,
      lifeAreaId: input.lifeAreaId,
      entryDate: input.entryDate,
      entryType: input.entryType,
      title: input.title.trim(),
      content: input.content.trim(),
      createdAt: now,
      updatedAt: now,
    };
    db.journalEntries.push(entry);
    writeDb(db);
    return entry;
  },

  async updateJournalEntry(
    userId: string,
    id: string,
    input: UpdateJournalEntryInput,
  ): Promise<JournalEntry> {
    const db = readDb();
    const index = db.journalEntries.findIndex((e) => e.id === id && e.userId === userId);
    if (index === -1) throw new Error('Journal entry not found.');
    const existing = db.journalEntries[index];
    const updated: JournalEntry = {
      ...existing,
      ...input,
      title: input.title !== undefined ? input.title.trim() : existing.title,
      content: input.content !== undefined ? input.content.trim() : existing.content,
      updatedAt: new Date().toISOString(),
    };
    db.journalEntries[index] = updated;
    writeDb(db);
    return updated;
  },

  async deleteJournalEntry(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.journalEntries = db.journalEntries.filter((e) => !(e.id === id && e.userId === userId));
    writeDb(db);
  },

  async getMonthlyReview(userId: string, year: number, month: number): Promise<MonthlyReview | null> {
    const db = readDb();
    return (
      db.monthlyReviews.find((r) => r.userId === userId && r.year === year && r.month === month) ??
      null
    );
  },

  async upsertMonthlyReview(userId: string, input: UpsertMonthlyReviewInput): Promise<MonthlyReview> {
    const db = readDb();
    const now = new Date().toISOString();
    const index = db.monthlyReviews.findIndex(
      (r) => r.userId === userId && r.year === input.year && r.month === input.month,
    );
    if (index !== -1) {
      const updated: MonthlyReview = {
        ...db.monthlyReviews[index],
        reflectionNotes: input.reflectionNotes,
        challengesAndLessons: input.challengesAndLessons,
        achievementsNotes: input.achievementsNotes,
        updatedAt: now,
      };
      db.monthlyReviews[index] = updated;
      writeDb(db);
      return updated;
    }

    const created: MonthlyReview = {
      id: crypto.randomUUID(),
      userId,
      year: input.year,
      month: input.month,
      reflectionNotes: input.reflectionNotes,
      challengesAndLessons: input.challengesAndLessons,
      achievementsNotes: input.achievementsNotes,
      createdAt: now,
      updatedAt: now,
    };
    db.monthlyReviews.push(created);
    writeDb(db);
    return created;
  },

  async getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    const db = readDb();
    const existing = db.notificationPreferences.find((p) => p.userId === userId);
    if (existing) return existing;

    const defaults: NotificationPreferences = {
      userId,
      taskReminders: true,
      deadlineAlerts: true,
      habitReminders: true,
      prayerReminders: true,
      weeklyReviewReminder: true,
      monthlyPlanningReminder: true,
      milestoneAlerts: true,
      channels: { inApp: true, email: false, webPush: false },
      updatedAt: new Date().toISOString(),
    };
    db.notificationPreferences.push(defaults);
    writeDb(db);
    return defaults;
  },

  async updateNotificationPreferences(
    userId: string,
    input: UpdateNotificationPreferencesInput,
  ): Promise<NotificationPreferences> {
    const db = readDb();
    const existing = await this.getNotificationPreferences(userId);
    const updated: NotificationPreferences = {
      ...existing,
      ...input,
      channels: input.channels ? { ...existing.channels, ...input.channels } : existing.channels,
      updatedAt: new Date().toISOString(),
    };
    const index = db.notificationPreferences.findIndex((p) => p.userId === userId);
    if (index !== -1) db.notificationPreferences[index] = updated;
    else db.notificationPreferences.push(updated);
    writeDb(db);
    return updated;
  },

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const db = readDb();
    return db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor));
  },

  async createNotification(userId: string, input: CreateNotificationInput): Promise<AppNotification> {
    const db = readDb();
    const now = new Date().toISOString();
    const item: AppNotification = {
      id: crypto.randomUUID(),
      userId,
      type: input.type,
      title: input.title.trim(),
      body: input.body.trim(),
      channel: 'in_app',
      scheduledFor: input.scheduledFor,
      deliveredAt: now,
      readAt: null,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    db.notifications.push(item);
    writeDb(db);
    return item;
  },

  async markNotificationRead(userId: string, id: string): Promise<void> {
    const db = readDb();
    const now = new Date().toISOString();
    db.notifications = db.notifications.map((n) =>
      n.id === id && n.userId === userId ? { ...n, readAt: n.readAt ?? now, updatedAt: now } : n,
    );
    writeDb(db);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const db = readDb();
    const now = new Date().toISOString();
    db.notifications = db.notifications.map((n) =>
      n.userId === userId && !n.readAt ? { ...n, readAt: now, updatedAt: now } : n,
    );
    writeDb(db);
  },

  async deleteNotification(userId: string, id: string): Promise<void> {
    const db = readDb();
    db.notifications = db.notifications.filter((n) => !(n.id === id && n.userId === userId));
    writeDb(db);
  },

  async getDashboardSummary(userId: string): Promise<DashboardSummary> {
    const db = readDb();
    const lifeAreas = db.lifeAreas.filter((la) => la.userId === userId && la.isActive);
    const annualGoals = db.annualGoals.filter((g) => g.userId === userId);
    const monthlyGoals = db.monthlyGoals.filter((g) => g.userId === userId);
    const projects = db.projects.filter((p) => p.userId === userId);
    const habits = db.habits.filter((h) => h.userId === userId && !h.isArchived);
    const habitLogs = db.habitLogs.filter((l) => l.userId === userId);
    const tasks = db.tasks.filter((t) => t.userId === userId);
    const calendarEvents = db.calendarEvents.filter((e) => e.userId === userId);
    return {
      lifeAreasCount: lifeAreas.length,
      projectsCount: projects.length,
      habitsCount: habits.length,
      tasksCount: tasks.length,
      annualGoalsCount: annualGoals.length,
      monthlyGoalsCount: monthlyGoals.length,
      annualGoals,
      monthlyGoals,
      projects,
      habits,
      habitLogs,
      tasks,
      calendarEvents,
    };
  },
};
