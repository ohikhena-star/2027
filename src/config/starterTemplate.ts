import type { HabitFrequency, Priority, ProjectCategory, ProjectStatus } from '@/types/domain';

export interface StarterLifeArea {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface StarterProject {
  name: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  lifeAreaSlug: string;
  notes: string;
}

export interface StarterHabit {
  title: string;
  description: string;
  lifeAreaSlug: string;
  frequencyType: HabitFrequency;
  selectedDays: number[];
}

export interface StarterLearningTask {
  title: string;
  description: string;
  lifeAreaSlug: string;
  priority: Priority;
  dueDate: string;
  notes: string;
}

export const STARTER_LIFE_AREAS: StarterLifeArea[] = [
  {
    name: 'Personal Development',
    slug: 'personal-development',
    description: 'Personal growth, reading, self-improvement, journaling, discipline and time management.',
    sortOrder: 1,
  },
  {
    name: 'Learning',
    slug: 'learning',
    description: 'Primary 2027 focus: design — courses, books, tutorials, case studies and creative practice.',
    sortOrder: 2,
  },
  {
    name: 'Career',
    slug: 'career',
    description: 'Professional development, portfolio, networking, visibility and skill progression.',
    sortOrder: 3,
  },
  {
    name: 'Projects & Business',
    slug: 'projects-business',
    description: 'Active ventures, creative consultancy, product launches and deferred brand initiatives.',
    sortOrder: 4,
  },
  {
    name: 'Finance',
    slug: 'finance',
    description: 'Income, budgets, expenses, savings, emergency fund, investments and business funding.',
    sortOrder: 5,
  },
  {
    name: 'Faith',
    slug: 'faith',
    description: 'Daily prayer, Bible study, devotional routines, prayer points, church and spiritual reflection.',
    sortOrder: 6,
  },
  {
    name: 'Health & Wellbeing',
    slug: 'health-wellbeing',
    description: 'Exercise, nutrition, rest, self-care and personal wellness routines.',
    sortOrder: 7,
  },
  {
    name: 'Relationships',
    slug: 'relationships',
    description: 'Family, friendships, social connections, relationship maintenance and quality time.',
    sortOrder: 8,
  },
  {
    name: 'Lifestyle & Experiences',
    slug: 'lifestyle-experiences',
    description: 'Personal outings, solo dates, creative events and new experiences (target: 2/month).',
    sortOrder: 9,
  },
  {
    name: 'Independence',
    slug: 'independence',
    description: 'Moving-out preparations, financial readiness, housing research and personal responsibility.',
    sortOrder: 10,
  },
];

export const STARTER_PROJECTS: StarterProject[] = [
  {
    name: '.showme.',
    description: 'Fashion technology and marketplace — first half of 2027 focus.',
    category: 'business',
    status: 'active',
    lifeAreaSlug: 'projects-business',
    notes: 'Planned for H1 2027 execution.',
  },
  {
    name: 'ROMEfind',
    description: 'Product development and relaunch — first half of 2027 focus.',
    category: 'business',
    status: 'active',
    lifeAreaSlug: 'projects-business',
    notes: 'Planned for H1 2027 product relaunch.',
  },
  {
    name: 'MEULY',
    description: 'Fashion editorial and magazine development — first half of 2027 focus.',
    category: 'business',
    status: 'planning',
    lifeAreaSlug: 'projects-business',
    notes: 'Editorial calendar and issue planning for H1 2027.',
  },
  {
    name: 'OMEU HQ',
    description: 'Creative and product consultancy — running throughout 2027.',
    category: 'business',
    status: 'active',
    lifeAreaSlug: 'projects-business',
    notes: 'Year-round consultancy operations.',
  },
  {
    name: 'Weekend Cake Co.',
    description: 'Cake truck preparation, procurement, installation and business launch — second half of 2027.',
    category: 'business',
    status: 'planning',
    lifeAreaSlug: 'projects-business',
    notes: 'Scheduled for H2 2027 rollout.',
  },
  {
    name: 'Glow Desk',
    description: 'Lip gloss brand — temporarily deferred while other priorities receive attention.',
    category: 'business',
    status: 'on_hold',
    lifeAreaSlug: 'projects-business',
    notes: 'On hold for 2027 until H1/H2 priorities are settled.',
  },
];

export const STARTER_HABITS: StarterHabit[] = [
  {
    title: 'Daily Prayer',
    description: 'Dedicated morning or evening prayer time.',
    lifeAreaSlug: 'faith',
    frequencyType: 'daily',
    selectedDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    title: 'Bible Study',
    description: 'Scripture reading and devotional reflection.',
    lifeAreaSlug: 'faith',
    frequencyType: 'daily',
    selectedDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    title: 'Reading',
    description: 'Read design, personal growth, or non-fiction chapters.',
    lifeAreaSlug: 'personal-development',
    frequencyType: 'daily',
    selectedDays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    title: 'Exercise',
    description: 'Movement, strength, or cardio wellness session.',
    lifeAreaSlug: 'health-wellbeing',
    frequencyType: 'specific_days',
    selectedDays: [1, 3, 5],
  },
  {
    title: 'Journaling',
    description: 'Reflect on wins, gratitude, and lessons learned.',
    lifeAreaSlug: 'personal-development',
    frequencyType: 'daily',
    selectedDays: [0, 1, 2, 3, 4, 5, 6],
  },
];

export const STARTER_LEARNING_TASKS: StarterLearningTask[] = [
  {
    title: 'UTK Product Design & Engineering Course',
    description: 'Confirm enrollment details, curriculum timeline, and budget allocation.',
    lifeAreaSlug: 'learning',
    priority: 'high',
    dueDate: '2027-01-20',
    notes: 'Cost to be determined.',
  },
  {
    title: 'Chike Illustration Course',
    description: 'Evaluate enrollment window and complete foundational illustration modules.',
    lifeAreaSlug: 'learning',
    priority: 'medium',
    dueDate: '2027-02-15',
    notes: 'Reference pricing: 35,000 early bird / 50,000 regular (NGN).',
  },
  {
    title: 'Brand Design Roadmap (Free)',
    description: 'Work through brand strategy, research, and visual identity design modules.',
    lifeAreaSlug: 'learning',
    priority: 'high',
    dueDate: '2027-01-31',
    notes: 'Free structured roadmap covering brand strategy, research, and identity design.',
  },
];

export interface StarterFinanceCategory {
  name: string;
  kind: 'income' | 'expense';
  scope: 'personal' | 'business';
}

export const STARTER_FINANCE_CATEGORIES: StarterFinanceCategory[] = [
  { name: 'Salary / Personal Income', kind: 'income', scope: 'personal' },
  { name: 'Freelance & Consulting', kind: 'income', scope: 'personal' },
  { name: 'Living & Groceries', kind: 'expense', scope: 'personal' },
  { name: 'Learning & Courses', kind: 'expense', scope: 'personal' },
  { name: 'Outings & Lifestyle', kind: 'expense', scope: 'personal' },
  { name: 'Client Retainers & Sales', kind: 'income', scope: 'business' },
  { name: 'Product & Procurement', kind: 'expense', scope: 'business' },
  { name: 'Operations & Tools', kind: 'expense', scope: 'business' },
];
