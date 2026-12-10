import {
  STARTER_FINANCE_CATEGORIES,
  STARTER_HABITS,
  STARTER_LEARNING_TASKS,
  STARTER_LIFE_AREAS,
  STARTER_PROJECTS,
} from '@/config/starterTemplate';
import { getSupabaseClient } from '@/lib/supabase';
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

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase credentials are not configured. Check .env or switch VITE_DATA_MODE=local.');
  }
  return client;
}

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email ?? ''),
    displayName: String(row.display_name ?? ''),
    welcomeMessage: String(row.welcome_message ?? ''),
    currencyCode: String(row.currency_code ?? 'NGN'),
    timezone: String(row.timezone ?? 'Africa/Lagos'),
    defaultPlanningYear: Number(row.default_planning_year ?? 2027),
    defaultPlanningMonth: Number(row.default_planning_month ?? 1),
    onboardingCompleted: Boolean(row.onboarding_completed),
    starterTemplateApplied: Boolean(row.starter_template_applied),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapLifeArea(row: Record<string, unknown>): LifeArea {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description ?? ''),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapAnnualGoal(row: Record<string, unknown>): AnnualGoal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    lifeAreaId: String(row.life_area_id),
    year: Number(row.year),
    title: String(row.title),
    description: String(row.description ?? ''),
    successCriteria: String(row.success_criteria ?? ''),
    targetDate: row.target_date ? String(row.target_date) : null,
    priority: row.priority as AnnualGoal['priority'],
    status: row.status as AnnualGoal['status'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMonthlyGoal(row: Record<string, unknown>): MonthlyGoal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    annualGoalId: row.annual_goal_id ? String(row.annual_goal_id) : null,
    lifeAreaId: String(row.life_area_id),
    year: Number(row.year),
    month: Number(row.month),
    title: String(row.title),
    description: String(row.description ?? ''),
    deadline: row.deadline ? String(row.deadline) : null,
    priority: row.priority as MonthlyGoal['priority'],
    status: row.status as MonthlyGoal['status'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMilestone(row: Record<string, unknown>): Milestone {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    annualGoalId: row.annual_goal_id ? String(row.annual_goal_id) : null,
    projectId: row.project_id ? String(row.project_id) : null,
    title: String(row.title),
    targetDate: row.target_date ? String(row.target_date) : null,
    isCompleted: Boolean(row.is_completed),
    completedAt: row.completed_at ? String(row.completed_at) : null,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapProject(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    lifeAreaId: row.life_area_id ? String(row.life_area_id) : null,
    name: String(row.name),
    description: String(row.description ?? ''),
    category: row.category as Project['category'],
    status: row.status as Project['status'],
    startDate: row.start_date ? String(row.start_date) : null,
    targetCompletionDate: row.target_completion_date ? String(row.target_completion_date) : null,
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapTask(row: Record<string, unknown>): Task {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title),
    description: String(row.description ?? ''),
    lifeAreaId: String(row.life_area_id),
    projectId: row.project_id ? String(row.project_id) : null,
    annualGoalId: row.annual_goal_id ? String(row.annual_goal_id) : null,
    monthlyGoalId: row.monthly_goal_id ? String(row.monthly_goal_id) : null,
    startDate: row.start_date ? String(row.start_date) : null,
    dueDate: row.due_date ? String(row.due_date) : null,
    plannedWeekStart: row.planned_week_start ? String(row.planned_week_start) : null,
    priority: row.priority as Task['priority'],
    status: row.status as Task['status'],
    estimatedMinutes: row.estimated_minutes != null ? Number(row.estimated_minutes) : null,
    notes: String(row.notes ?? ''),
    originalDueDate: row.original_due_date ? String(row.original_due_date) : null,
    carryForwardCount: Number(row.carry_forward_count ?? 0),
    lastCarriedAt: row.last_carried_at ? String(row.last_carried_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCalendarEvent(row: Record<string, unknown>): CalendarEvent {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    lifeAreaId: row.life_area_id ? String(row.life_area_id) : null,
    projectId: row.project_id ? String(row.project_id) : null,
    title: String(row.title),
    description: String(row.description ?? ''),
    eventType: row.event_type as CalendarEvent['eventType'],
    startAt: String(row.start_at),
    endAt: row.end_at ? String(row.end_at) : null,
    isAllDay: Boolean(row.is_all_day),
    recurrenceRule: row.recurrence_rule ? String(row.recurrence_rule) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapHabit(row: Record<string, unknown>): Habit {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    lifeAreaId: String(row.life_area_id),
    title: String(row.title),
    description: String(row.description ?? ''),
    frequencyType: row.frequency_type as Habit['frequencyType'],
    selectedDays: Array.isArray(row.selected_days) ? (row.selected_days as number[]) : [0, 1, 2, 3, 4, 5, 6],
    targetPerWeek: row.target_per_week != null ? Number(row.target_per_week) : null,
    isArchived: Boolean(row.is_archived),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapHabitLog(row: Record<string, unknown>): HabitLog {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    habitId: String(row.habit_id),
    logDate: String(row.log_date),
    completed: Boolean(row.completed),
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapFinanceCategory(row: Record<string, unknown>): FinanceCategory {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    kind: row.kind as FinanceCategory['kind'],
    scope: row.scope as FinanceCategory['scope'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    scope: row.scope as Transaction['scope'],
    type: row.type as Transaction['type'],
    categoryId: String(row.category_id),
    projectId: row.project_id ? String(row.project_id) : null,
    amount: Number(row.amount),
    status: row.status as Transaction['status'],
    occurredOn: String(row.occurred_on),
    description: String(row.description ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMonthlyBudget(row: Record<string, unknown>): MonthlyBudget {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    scope: row.scope as MonthlyBudget['scope'],
    categoryId: String(row.category_id),
    year: Number(row.year),
    month: Number(row.month),
    limitAmount: Number(row.limit_amount),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapSavingsGoal(row: Record<string, unknown>): SavingsGoal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    goalType: row.goal_type as SavingsGoal['goalType'],
    targetAmount: Number(row.target_amount),
    targetDate: row.target_date ? String(row.target_date) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapSavingsContribution(row: Record<string, unknown>): SavingsContribution {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    savingsGoalId: String(row.savings_goal_id),
    amount: Number(row.amount),
    contributedOn: String(row.contributed_on),
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapInvestmentOrFunding(row: Record<string, unknown>): InvestmentOrFunding {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    entryType: row.entry_type as InvestmentOrFunding['entryType'],
    projectId: row.project_id ? String(row.project_id) : null,
    name: String(row.name),
    allocationCategory: String(row.allocation_category ?? ''),
    amount: Number(row.amount),
    allocatedOn: String(row.allocated_on),
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapJournalEntry(row: Record<string, unknown>): JournalEntry {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    lifeAreaId: row.life_area_id ? String(row.life_area_id) : null,
    entryDate: String(row.entry_date),
    entryType: row.entry_type as JournalEntry['entryType'],
    title: String(row.title ?? ''),
    content: String(row.content),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMonthlyReview(row: Record<string, unknown>): MonthlyReview {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    year: Number(row.year),
    month: Number(row.month),
    reflectionNotes: String(row.reflection_notes ?? ''),
    challengesAndLessons: String(row.challenges_and_lessons ?? ''),
    achievementsNotes: String(row.achievements_notes ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapNotificationPreferences(row: Record<string, unknown>): NotificationPreferences {
  const ch = (row.channels as Record<string, unknown> | undefined) ?? {};
  return {
    userId: String(row.user_id),
    taskReminders: Boolean(row.task_reminders),
    deadlineAlerts: Boolean(row.deadline_alerts),
    habitReminders: Boolean(row.habit_reminders),
    prayerReminders: Boolean(row.prayer_reminders),
    weeklyReviewReminder: Boolean(row.weekly_review_reminder),
    monthlyPlanningReminder: Boolean(row.monthly_planning_reminder),
    milestoneAlerts: Boolean(row.milestone_alerts),
    channels: {
      inApp: ch.in_app !== false,
      email: Boolean(ch.email),
      webPush: Boolean(ch.web_push),
    },
    updatedAt: String(row.updated_at),
  };
}

function mapNotification(row: Record<string, unknown>): AppNotification {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    type: row.type as AppNotification['type'],
    title: String(row.title),
    body: String(row.body),
    channel: row.channel as AppNotification['channel'],
    scheduledFor: String(row.scheduled_for),
    deliveredAt: row.delivered_at ? String(row.delivered_at) : null,
    readAt: row.read_at ? String(row.read_at) : null,
    entityType: row.entity_type ? String(row.entity_type) : null,
    entityId: row.entity_id ? String(row.entity_id) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export const supabaseDataAdapter: DataAdapter = {
  mode: 'supabase',

  async getSession(): Promise<UserSession | null> {
    const client = requireClient();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    const user = data.session?.user;
    if (!user) return null;
    return {
      id: user.id,
      email: user.email ?? '',
      displayName: (user.user_metadata?.display_name as string | undefined) ?? user.email?.split('@')[0] ?? 'User',
    };
  },

  async signUp({ email, password, displayName }: SignUpInput): Promise<UserSession> {
    const client = requireClient();
    const { data, error } = await client.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { display_name: displayName.trim() } },
    });
    if (error) throw error;
    if (!data.user || !data.session) {
      throw new Error('Account created! Please check your email to confirm your account, then sign in.');
    }

    await client.from('profiles').upsert({
      id: data.user.id,
      email: data.user.email,
      display_name: displayName.trim(),
    });

    return {
      id: data.user.id,
      email: data.user.email ?? email,
      displayName: displayName.trim(),
    };
  },

  async signIn({ email, password }: SignInInput): Promise<UserSession> {
    const client = requireClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    return {
      id: data.user.id,
      email: data.user.email ?? email,
      displayName: (data.user.user_metadata?.display_name as string | undefined) ?? email.split('@')[0],
    };
  },

  async signOut(): Promise<void> {
    const client = requireClient();
    const { error } = await client.auth.signOut();
    if (error) throw error;
  },

  async getProfile(userId: string): Promise<UserProfile> {
    const client = requireClient();
    const { data, error } = await client.from('profiles').select('*').eq('id', userId).single();
    if (error) throw error;
    return mapProfile(data);
  },

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserProfile> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.displayName !== undefined) payload.display_name = input.displayName;
    if (input.welcomeMessage !== undefined) payload.welcome_message = input.welcomeMessage;
    if (input.currencyCode !== undefined) payload.currency_code = input.currencyCode;
    if (input.timezone !== undefined) payload.timezone = input.timezone;
    if (input.defaultPlanningYear !== undefined) payload.default_planning_year = input.defaultPlanningYear;
    if (input.defaultPlanningMonth !== undefined) payload.default_planning_month = input.defaultPlanningMonth;

    const { data, error } = await client.from('profiles').update(payload).eq('id', userId).select('*').single();
    if (error) throw error;
    return mapProfile(data);
  },

  async applyStarterTemplate(userId: string): Promise<UserProfile> {
    const client = requireClient();
    const { data: areas, error: areasError } = await client
      .from('life_areas')
      .upsert(
        STARTER_LIFE_AREAS.map((a) => ({
          user_id: userId,
          name: a.name,
          slug: a.slug,
          description: a.description,
          sort_order: a.sortOrder,
        })),
        { onConflict: 'user_id,slug' },
      )
      .select('*');
    if (areasError) throw areasError;

    const areaMap = new Map((areas ?? []).map((a) => [String(a.slug), String(a.id)]));

    await client.from('projects').insert(
      STARTER_PROJECTS.map((p) => ({
        user_id: userId,
        life_area_id: areaMap.get(p.lifeAreaSlug) ?? null,
        name: p.name,
        description: p.description,
        category: p.category,
        status: p.status,
        start_date: '2027-01-01',
        notes: p.notes,
      })),
    );

    await client.from('habits').insert(
      STARTER_HABITS.map((h) => ({
        user_id: userId,
        life_area_id: areaMap.get(h.lifeAreaSlug),
        title: h.title,
        description: h.description,
        frequency_type: h.frequencyType,
        selected_days: h.selectedDays,
      })),
    );

    await client.from('tasks').insert(
      STARTER_LEARNING_TASKS.map((t) => ({
        user_id: userId,
        life_area_id: areaMap.get(t.lifeAreaSlug),
        title: t.title,
        description: t.description,
        priority: t.priority,
        due_date: t.dueDate,
        original_due_date: t.dueDate,
        notes: t.notes,
      })),
    );

    await client.from('finance_categories').insert(
      STARTER_FINANCE_CATEGORIES.map((c) => ({
        user_id: userId,
        name: c.name,
        kind: c.kind,
        scope: c.scope,
      })),
    );

    const { data, error } = await client
      .from('profiles')
      .update({ onboarding_completed: true, starter_template_applied: true })
      .eq('id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapProfile(data);
  },

  async startBlankWorkspace(userId: string): Promise<UserProfile> {
    const client = requireClient();
    const { data, error } = await client
      .from('profiles')
      .update({ onboarding_completed: true })
      .eq('id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapProfile(data);
  },

  async listLifeAreas(userId: string): Promise<LifeArea[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('life_areas')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapLifeArea);
  },

  async createLifeArea(userId: string, input: CreateLifeAreaInput): Promise<LifeArea> {
    const client = requireClient();
    const slug = `${input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const { data, error } = await client
      .from('life_areas')
      .insert({ user_id: userId, name: input.name.trim(), slug, description: input.description.trim() })
      .select('*')
      .single();
    if (error) throw error;
    return mapLifeArea(data);
  },

  async updateLifeArea(userId: string, id: string, input: UpdateLifeAreaInput): Promise<LifeArea> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.isActive !== undefined) payload.is_active = input.isActive;
    if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;

    const { data, error } = await client
      .from('life_areas')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapLifeArea(data);
  },

  async deleteLifeArea(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('life_areas').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listAnnualGoals(userId: string, year?: number): Promise<AnnualGoal[]> {
    const client = requireClient();
    let query = client.from('annual_goals').select('*').eq('user_id', userId);
    if (year !== undefined) query = query.eq('year', year);
    const { data, error } = await query.order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapAnnualGoal);
  },

  async createAnnualGoal(userId: string, input: CreateAnnualGoalInput): Promise<AnnualGoal> {
    const client = requireClient();
    const { data, error } = await client
      .from('annual_goals')
      .insert({
        user_id: userId,
        life_area_id: input.lifeAreaId,
        year: input.year,
        title: input.title.trim(),
        description: input.description.trim(),
        success_criteria: input.successCriteria.trim(),
        target_date: input.targetDate,
        priority: input.priority,
        status: input.status ?? 'not_started',
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapAnnualGoal(data);
  },

  async updateAnnualGoal(userId: string, id: string, input: UpdateAnnualGoalInput): Promise<AnnualGoal> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.year !== undefined) payload.year = input.year;
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.successCriteria !== undefined) payload.success_criteria = input.successCriteria.trim();
    if (input.targetDate !== undefined) payload.target_date = input.targetDate;
    if (input.priority !== undefined) payload.priority = input.priority;
    if (input.status !== undefined) payload.status = input.status;

    const { data, error } = await client
      .from('annual_goals')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapAnnualGoal(data);
  },

  async deleteAnnualGoal(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('annual_goals').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listMonthlyGoals(userId: string, filter?: { year?: number; month?: number }): Promise<MonthlyGoal[]> {
    const client = requireClient();
    let query = client.from('monthly_goals').select('*').eq('user_id', userId);
    if (filter?.year !== undefined) query = query.eq('year', filter.year);
    if (filter?.month !== undefined) query = query.eq('month', filter.month);
    const { data, error } = await query
      .order('year', { ascending: true })
      .order('month', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapMonthlyGoal);
  },

  async createMonthlyGoal(userId: string, input: CreateMonthlyGoalInput): Promise<MonthlyGoal> {
    const client = requireClient();
    const { data, error } = await client
      .from('monthly_goals')
      .insert({
        user_id: userId,
        annual_goal_id: input.annualGoalId,
        life_area_id: input.lifeAreaId,
        year: input.year,
        month: input.month,
        title: input.title.trim(),
        description: input.description.trim(),
        deadline: input.deadline,
        priority: input.priority,
        status: input.status ?? 'not_started',
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapMonthlyGoal(data);
  },

  async updateMonthlyGoal(userId: string, id: string, input: UpdateMonthlyGoalInput): Promise<MonthlyGoal> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.annualGoalId !== undefined) payload.annual_goal_id = input.annualGoalId;
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.year !== undefined) payload.year = input.year;
    if (input.month !== undefined) payload.month = input.month;
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.deadline !== undefined) payload.deadline = input.deadline;
    if (input.priority !== undefined) payload.priority = input.priority;
    if (input.status !== undefined) payload.status = input.status;

    const { data, error } = await client
      .from('monthly_goals')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapMonthlyGoal(data);
  },

  async deleteMonthlyGoal(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('monthly_goals').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listMilestones(
    userId: string,
    filter?: { annualGoalId?: string; projectId?: string },
  ): Promise<Milestone[]> {
    const client = requireClient();
    let query = client.from('milestones').select('*').eq('user_id', userId);
    if (filter?.annualGoalId !== undefined) query = query.eq('annual_goal_id', filter.annualGoalId);
    if (filter?.projectId !== undefined) query = query.eq('project_id', filter.projectId);
    const { data, error } = await query.order('sort_order', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapMilestone);
  },

  async createMilestone(userId: string, input: CreateMilestoneInput): Promise<Milestone> {
    const client = requireClient();
    const { data, error } = await client
      .from('milestones')
      .insert({
        user_id: userId,
        annual_goal_id: input.annualGoalId ?? null,
        project_id: input.projectId ?? null,
        title: input.title.trim(),
        target_date: input.targetDate,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapMilestone(data);
  },

  async updateMilestone(userId: string, id: string, input: UpdateMilestoneInput): Promise<Milestone> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.targetDate !== undefined) payload.target_date = input.targetDate;
    if (input.isCompleted !== undefined) {
      payload.is_completed = input.isCompleted;
      payload.completed_at = input.isCompleted ? new Date().toISOString() : null;
    }
    if (input.sortOrder !== undefined) payload.sort_order = input.sortOrder;

    const { data, error } = await client
      .from('milestones')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapMilestone(data);
  },

  async deleteMilestone(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('milestones').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listProjects(userId: string): Promise<Project[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapProject);
  },

  async createProject(userId: string, input: CreateProjectInput): Promise<Project> {
    const client = requireClient();
    const { data, error } = await client
      .from('projects')
      .insert({
        user_id: userId,
        life_area_id: input.lifeAreaId,
        name: input.name.trim(),
        description: input.description.trim(),
        category: input.category,
        status: input.status,
        start_date: input.startDate,
        target_completion_date: input.targetCompletionDate,
        notes: input.notes.trim(),
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapProject(data);
  },

  async updateProject(userId: string, id: string, input: UpdateProjectInput): Promise<Project> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.category !== undefined) payload.category = input.category;
    if (input.status !== undefined) payload.status = input.status;
    if (input.startDate !== undefined) payload.start_date = input.startDate;
    if (input.targetCompletionDate !== undefined) payload.target_completion_date = input.targetCompletionDate;
    if (input.notes !== undefined) payload.notes = input.notes;

    const { data, error } = await client
      .from('projects')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapProject(data);
  },

  async deleteProject(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('projects').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listTasks(userId: string): Promise<Task[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('due_date', { ascending: true, nullsFirst: false });
    if (error) throw error;
    return (data ?? []).map(mapTask);
  },

  async createTask(userId: string, input: CreateTaskInput): Promise<Task> {
    const client = requireClient();
    const status = input.status ?? 'not_started';
    const { data, error } = await client
      .from('tasks')
      .insert({
        user_id: userId,
        title: input.title.trim(),
        description: input.description.trim(),
        life_area_id: input.lifeAreaId,
        project_id: input.projectId,
        annual_goal_id: input.annualGoalId,
        monthly_goal_id: input.monthlyGoalId,
        start_date: input.startDate,
        due_date: input.dueDate,
        planned_week_start: input.plannedWeekStart ?? null,
        priority: input.priority,
        status,
        estimated_minutes: input.estimatedMinutes,
        notes: input.notes.trim(),
        original_due_date: input.dueDate,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapTask(data);
  },

  async updateTask(userId: string, id: string, input: UpdateTaskInput): Promise<Task> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.projectId !== undefined) payload.project_id = input.projectId;
    if (input.annualGoalId !== undefined) payload.annual_goal_id = input.annualGoalId;
    if (input.monthlyGoalId !== undefined) payload.monthly_goal_id = input.monthlyGoalId;
    if (input.startDate !== undefined) payload.start_date = input.startDate;
    if (input.dueDate !== undefined) payload.due_date = input.dueDate;
    if (input.plannedWeekStart !== undefined) payload.planned_week_start = input.plannedWeekStart;
    if (input.priority !== undefined) payload.priority = input.priority;
    if (input.status !== undefined) {
      payload.status = input.status;
      payload.completed_at = input.status === 'completed' ? new Date().toISOString() : null;
    }
    if (input.estimatedMinutes !== undefined) payload.estimated_minutes = input.estimatedMinutes;
    if (input.notes !== undefined) payload.notes = input.notes.trim();

    const { data, error } = await client
      .from('tasks')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapTask(data);
  },

  async carryForwardTask(userId: string, id: string, input: CarryForwardTaskInput): Promise<Task> {
    const client = requireClient();
    const { data: existing, error: fetchError } = await client
      .from('tasks')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();
    if (fetchError) throw fetchError;

    const { data, error } = await client
      .from('tasks')
      .update({
        due_date: input.dueDate,
        planned_week_start:
          input.plannedWeekStart !== undefined
            ? input.plannedWeekStart
            : existing.planned_week_start,
        original_due_date: existing.original_due_date ?? existing.due_date,
        carry_forward_count: Number(existing.carry_forward_count ?? 0) + 1,
        last_carried_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapTask(data);
  },

  async deleteTask(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('tasks').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listCalendarEvents(userId: string): Promise<CalendarEvent[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('calendar_events')
      .select('*')
      .eq('user_id', userId)
      .order('start_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapCalendarEvent);
  },

  async createCalendarEvent(userId: string, input: CreateCalendarEventInput): Promise<CalendarEvent> {
    const client = requireClient();
    const { data, error } = await client
      .from('calendar_events')
      .insert({
        user_id: userId,
        life_area_id: input.lifeAreaId,
        project_id: input.projectId,
        title: input.title.trim(),
        description: input.description.trim(),
        event_type: input.eventType,
        start_at: input.startAt,
        end_at: input.endAt,
        is_all_day: input.isAllDay,
        recurrence_rule: input.recurrenceRule,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapCalendarEvent(data);
  },

  async updateCalendarEvent(userId: string, id: string, input: UpdateCalendarEventInput): Promise<CalendarEvent> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.projectId !== undefined) payload.project_id = input.projectId;
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.eventType !== undefined) payload.event_type = input.eventType;
    if (input.startAt !== undefined) payload.start_at = input.startAt;
    if (input.endAt !== undefined) payload.end_at = input.endAt;
    if (input.isAllDay !== undefined) payload.is_all_day = input.isAllDay;
    if (input.recurrenceRule !== undefined) payload.recurrence_rule = input.recurrenceRule;

    const { data, error } = await client
      .from('calendar_events')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapCalendarEvent(data);
  },

  async deleteCalendarEvent(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('calendar_events').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listHabits(userId: string): Promise<Habit[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapHabit);
  },

  async createHabit(userId: string, input: CreateHabitInput): Promise<Habit> {
    const client = requireClient();
    const { data, error } = await client
      .from('habits')
      .insert({
        user_id: userId,
        life_area_id: input.lifeAreaId,
        title: input.title.trim(),
        description: input.description.trim(),
        frequency_type: input.frequencyType,
        selected_days: input.selectedDays,
        target_per_week: input.targetPerWeek,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapHabit(data);
  },

  async updateHabit(userId: string, id: string, input: UpdateHabitInput): Promise<Habit> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.frequencyType !== undefined) payload.frequency_type = input.frequencyType;
    if (input.selectedDays !== undefined) payload.selected_days = input.selectedDays;
    if (input.targetPerWeek !== undefined) payload.target_per_week = input.targetPerWeek;
    if (input.isArchived !== undefined) payload.is_archived = input.isArchived;

    const { data, error } = await client
      .from('habits')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapHabit(data);
  },

  async deleteHabit(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('habits').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listHabitLogs(userId: string): Promise<HabitLog[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .order('log_date', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapHabitLog);
  },

  async toggleHabitLog(userId: string, habitId: string, logDate: string): Promise<HabitLog | null> {
    const client = requireClient();
    const { data: existing } = await client
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('habit_id', habitId)
      .eq('log_date', logDate)
      .maybeSingle();

    if (existing) {
      const { error } = await client
        .from('habit_logs')
        .delete()
        .eq('id', existing.id)
        .eq('user_id', userId);
      if (error) throw error;
      return null;
    }

    const { data, error } = await client
      .from('habit_logs')
      .insert({
        user_id: userId,
        habit_id: habitId,
        log_date: logDate,
        completed: true,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapHabitLog(data);
  },

  async listFinanceCategories(userId: string): Promise<FinanceCategory[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('finance_categories')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapFinanceCategory);
  },

  async createFinanceCategory(userId: string, input: CreateFinanceCategoryInput): Promise<FinanceCategory> {
    const client = requireClient();
    const { data, error } = await client
      .from('finance_categories')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        kind: input.kind,
        scope: input.scope,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapFinanceCategory(data);
  },

  async deleteFinanceCategory(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('finance_categories').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listTransactions(userId: string): Promise<Transaction[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('occurred_on', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapTransaction);
  },

  async createTransaction(userId: string, input: CreateTransactionInput): Promise<Transaction> {
    const client = requireClient();
    const { data, error } = await client
      .from('transactions')
      .insert({
        user_id: userId,
        scope: input.scope,
        type: input.type,
        category_id: input.categoryId,
        project_id: input.projectId,
        amount: input.amount,
        status: input.status,
        occurred_on: input.occurredOn,
        description: input.description.trim(),
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapTransaction(data);
  },

  async updateTransaction(userId: string, id: string, input: UpdateTransactionInput): Promise<Transaction> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.scope !== undefined) payload.scope = input.scope;
    if (input.type !== undefined) payload.type = input.type;
    if (input.categoryId !== undefined) payload.category_id = input.categoryId;
    if (input.projectId !== undefined) payload.project_id = input.projectId;
    if (input.amount !== undefined) payload.amount = input.amount;
    if (input.status !== undefined) payload.status = input.status;
    if (input.occurredOn !== undefined) payload.occurred_on = input.occurredOn;
    if (input.description !== undefined) payload.description = input.description.trim();

    const { data, error } = await client
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapTransaction(data);
  },

  async deleteTransaction(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('transactions').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listMonthlyBudgets(
    userId: string,
    filter?: { year?: number; month?: number },
  ): Promise<MonthlyBudget[]> {
    const client = requireClient();
    let query = client.from('monthly_budgets').select('*').eq('user_id', userId);
    if (filter?.year !== undefined) query = query.eq('year', filter.year);
    if (filter?.month !== undefined) query = query.eq('month', filter.month);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(mapMonthlyBudget);
  },

  async upsertMonthlyBudget(userId: string, input: UpsertMonthlyBudgetInput): Promise<MonthlyBudget> {
    const client = requireClient();
    const { data, error } = await client
      .from('monthly_budgets')
      .upsert(
        {
          user_id: userId,
          scope: input.scope,
          category_id: input.categoryId,
          year: input.year,
          month: input.month,
          limit_amount: input.limitAmount,
        },
        { onConflict: 'user_id,scope,category_id,year,month' },
      )
      .select('*')
      .single();
    if (error) throw error;
    return mapMonthlyBudget(data);
  },

  async deleteMonthlyBudget(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('monthly_budgets').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listSavingsGoals(userId: string): Promise<SavingsGoal[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('savings_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data ?? []).map(mapSavingsGoal);
  },

  async createSavingsGoal(userId: string, input: CreateSavingsGoalInput): Promise<SavingsGoal> {
    const client = requireClient();
    const { data, error } = await client
      .from('savings_goals')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        goal_type: input.goalType,
        target_amount: input.targetAmount,
        target_date: input.targetDate,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapSavingsGoal(data);
  },

  async deleteSavingsGoal(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('savings_goals').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async listSavingsContributions(userId: string): Promise<SavingsContribution[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('savings_contributions')
      .select('*')
      .eq('user_id', userId)
      .order('contributed_on', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapSavingsContribution);
  },

  async createSavingsContribution(
    userId: string,
    input: CreateSavingsContributionInput,
  ): Promise<SavingsContribution> {
    const client = requireClient();
    const { data, error } = await client
      .from('savings_contributions')
      .insert({
        user_id: userId,
        savings_goal_id: input.savingsGoalId,
        amount: input.amount,
        contributed_on: input.contributedOn,
        notes: input.notes.trim(),
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapSavingsContribution(data);
  },

  async listInvestmentsAndFunding(userId: string): Promise<InvestmentOrFunding[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('investments_and_funding')
      .select('*')
      .eq('user_id', userId)
      .order('allocated_on', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapInvestmentOrFunding);
  },

  async createInvestmentOrFunding(
    userId: string,
    input: CreateInvestmentOrFundingInput,
  ): Promise<InvestmentOrFunding> {
    const client = requireClient();
    const { data, error } = await client
      .from('investments_and_funding')
      .insert({
        user_id: userId,
        entry_type: input.entryType,
        project_id: input.projectId,
        name: input.name.trim(),
        allocation_category: input.allocationCategory.trim(),
        amount: input.amount,
        allocated_on: input.allocatedOn,
        notes: input.notes.trim(),
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapInvestmentOrFunding(data);
  },

  async deleteInvestmentOrFunding(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('investments_and_funding')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw error;
  },

  async listJournalEntries(userId: string): Promise<JournalEntry[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('journal_entries')
      .select('*')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapJournalEntry);
  },

  async createJournalEntry(userId: string, input: CreateJournalEntryInput): Promise<JournalEntry> {
    const client = requireClient();
    const { data, error } = await client
      .from('journal_entries')
      .insert({
        user_id: userId,
        life_area_id: input.lifeAreaId,
        entry_date: input.entryDate,
        entry_type: input.entryType,
        title: input.title.trim(),
        content: input.content.trim(),
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapJournalEntry(data);
  },

  async updateJournalEntry(
    userId: string,
    id: string,
    input: UpdateJournalEntryInput,
  ): Promise<JournalEntry> {
    const client = requireClient();
    const payload: Record<string, unknown> = {};
    if (input.lifeAreaId !== undefined) payload.life_area_id = input.lifeAreaId;
    if (input.entryDate !== undefined) payload.entry_date = input.entryDate;
    if (input.entryType !== undefined) payload.entry_type = input.entryType;
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.content !== undefined) payload.content = input.content.trim();

    const { data, error } = await client
      .from('journal_entries')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*')
      .single();
    if (error) throw error;
    return mapJournalEntry(data);
  },

  async deleteJournalEntry(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('journal_entries').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async getMonthlyReview(userId: string, year: number, month: number): Promise<MonthlyReview | null> {
    const client = requireClient();
    const { data, error } = await client
      .from('monthly_reviews')
      .select('*')
      .eq('user_id', userId)
      .eq('year', year)
      .eq('month', month)
      .maybeSingle();
    if (error) throw error;
    return data ? mapMonthlyReview(data) : null;
  },

  async upsertMonthlyReview(userId: string, input: UpsertMonthlyReviewInput): Promise<MonthlyReview> {
    const client = requireClient();
    const { data, error } = await client
      .from('monthly_reviews')
      .upsert(
        {
          user_id: userId,
          year: input.year,
          month: input.month,
          reflection_notes: input.reflectionNotes,
          challenges_and_lessons: input.challengesAndLessons,
          achievements_notes: input.achievementsNotes,
        },
        { onConflict: 'user_id,year,month' },
      )
      .select('*')
      .single();
    if (error) throw error;
    return mapMonthlyReview(data);
  },

  async getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    const client = requireClient();
    const { data, error } = await client
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    if (data) return mapNotificationPreferences(data);

    const { data: created, error: insertError } = await client
      .from('notification_preferences')
      .insert({ user_id: userId })
      .select('*')
      .single();
    if (insertError) throw insertError;
    return mapNotificationPreferences(created);
  },

  async updateNotificationPreferences(
    userId: string,
    input: UpdateNotificationPreferencesInput,
  ): Promise<NotificationPreferences> {
    const client = requireClient();
    const payload: Record<string, unknown> = { user_id: userId };
    if (input.taskReminders !== undefined) payload.task_reminders = input.taskReminders;
    if (input.deadlineAlerts !== undefined) payload.deadline_alerts = input.deadlineAlerts;
    if (input.habitReminders !== undefined) payload.habit_reminders = input.habitReminders;
    if (input.prayerReminders !== undefined) payload.prayer_reminders = input.prayerReminders;
    if (input.weeklyReviewReminder !== undefined) payload.weekly_review_reminder = input.weeklyReviewReminder;
    if (input.monthlyPlanningReminder !== undefined) payload.monthly_planning_reminder = input.monthlyPlanningReminder;
    if (input.milestoneAlerts !== undefined) payload.milestone_alerts = input.milestoneAlerts;
    if (input.channels !== undefined) {
      payload.channels = {
        in_app: input.channels.inApp,
        email: input.channels.email,
        web_push: input.channels.webPush,
      };
    }

    const { data, error } = await client
      .from('notification_preferences')
      .upsert(payload, { onConflict: 'user_id' })
      .select('*')
      .single();
    if (error) throw error;
    return mapNotificationPreferences(data);
  },

  async listNotifications(userId: string): Promise<AppNotification[]> {
    const client = requireClient();
    const { data, error } = await client
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('scheduled_for', { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapNotification);
  },

  async createNotification(userId: string, input: CreateNotificationInput): Promise<AppNotification> {
    const client = requireClient();
    const { data, error } = await client
      .from('notifications')
      .insert({
        user_id: userId,
        type: input.type,
        title: input.title.trim(),
        body: input.body.trim(),
        channel: 'in_app',
        scheduled_for: input.scheduledFor,
        delivered_at: new Date().toISOString(),
        entity_type: input.entityType ?? null,
        entity_id: input.entityId ?? null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapNotification(data);
  },

  async markNotificationRead(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw error;
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const client = requireClient();
    const { error } = await client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .is('read_at', null);
    if (error) throw error;
  },

  async deleteNotification(userId: string, id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('notifications').delete().eq('id', id).eq('user_id', userId);
    if (error) throw error;
  },

  async getDashboardSummary(userId: string): Promise<DashboardSummary> {
    const client = requireClient();
    const [areasRes, annualRes, monthlyRes, projectsRes, habitsRes, habitLogsRes, tasksRes, eventsRes] =
      await Promise.all([
        client.from('life_areas').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('is_active', true),
        client.from('annual_goals').select('*').eq('user_id', userId),
        client.from('monthly_goals').select('*').eq('user_id', userId),
        client.from('projects').select('*').eq('user_id', userId),
        client.from('habits').select('*').eq('user_id', userId).eq('is_archived', false),
        client.from('habit_logs').select('*').eq('user_id', userId),
        client.from('tasks').select('*').eq('user_id', userId),
        client.from('calendar_events').select('*').eq('user_id', userId),
      ]);

    const annualGoals = (annualRes.data ?? []).map(mapAnnualGoal);
    const monthlyGoals = (monthlyRes.data ?? []).map(mapMonthlyGoal);
    const projects = (projectsRes.data ?? []).map(mapProject);
    const habits = (habitsRes.data ?? []).map(mapHabit);
    const habitLogs = (habitLogsRes.data ?? []).map(mapHabitLog);
    const tasks = (tasksRes.data ?? []).map(mapTask);
    const calendarEvents = (eventsRes.data ?? []).map(mapCalendarEvent);

    return {
      lifeAreasCount: areasRes.count ?? 0,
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
