export type Task = {
  id: string;
  title: string;
  category: 'work' | 'discipline' | 'physical' | 'custom';
  completed: boolean;
  isCustom?: boolean;
  color?: string;
  isDaily?: boolean; // Added isDaily
};

export type Habit = {
  id: string;
  title: string;
  type: 'good' | 'bad';
  streakCount: number;
  lastCheckedDate: string | null; // ISO string YYYY-MM-DD
  createdAt?: string;
};

export type LogEntry = {
  id: string;
  date: string;
  content: string;
};

export type JournalEntry = {
  id: string;
  type: string;
  date: string;
  content: string;
};

export type DailyStats = {
  date: string;
  habitsChecked: number;
  tasksCompleted: number;
};

export type MindNode = {
  id: string;
  text: string;
  children: MindNode[];
  isCompleted?: boolean;
  x?: number;
  y?: number;
  color?: string;
};

export type CrmTask = {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string;
};

export type Client = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  notes?: string;
  createdAt: string;
  tasks?: CrmTask[];
};

export type DealStatus = 'lead' | 'contacted' | 'negotiation' | 'won' | 'lost';

export type Deal = {
  id: string;
  clientId: string;
  title: string;
  value: number;
  status: DealStatus;
  createdAt: string;
  tasks?: CrmTask[];
};

export type TransactionType = 'income' | 'expense';

export type Transaction = {
  id: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
};

export type Settings = {
  enabledTabs: string[];
  tabOrder?: string[];
  themeColor: string;
  themeFont: string;
  mentorPersona: string;
  customMentorInstruction: string;
  customJournals: { id: string; name: string }[];
};

export type WeightEntry = {
  date: string;
  weight: number;
};

export type AppState = {
  userName: string | null;
  dailyTasksDate: string; // To reset daily tasks
  tasks: Task[];
  habits: Habit[];
  logs: LogEntry[];
  journals: JournalEntry[];
  stats: Record<string, DailyStats>; // key is YYYY-MM-DD date string
  mindmaps: MindNode[];
  clients?: Client[];
  deals?: Deal[];
  transactions?: Transaction[];
  weightHistory?: WeightEntry[];
  settings: Settings;
};

export const INITIAL_STATE: AppState = {
  userName: null,
  dailyTasksDate: new Date().toISOString().split('T')[0],
  tasks: [
    { id: 't1', title: '2 часа плотного ворка (Pomodoro)', category: 'work', completed: false, isDaily: true },
    { id: 't3', title: 'Физическая нагрузка', category: 'physical', completed: false, isDaily: true },
    { id: 't4', title: 'Чтение (20 страниц сложного текста)', category: 'discipline', completed: false, isDaily: true },
  ],
  habits: [
    { id: 'h1', title: 'Ранний подъем (до 8:00)', type: 'good', streakCount: 0, lastCheckedDate: null },
    { id: 'h2', title: 'Прием БАДов', type: 'good', streakCount: 0, lastCheckedDate: null },
  ],
  logs: [],
  journals: [],
  stats: {},
  mindmaps: [
    {
      id: 'mm-1',
      text: 'Приоритеты на год',
      children: [
        { id: 'mm-1-1', text: 'Набрать массу до 70кг', children: [], isCompleted: false }
      ]
    }
  ],
  clients: [],
  deals: [],
  transactions: [],
  settings: {
    enabledTabs: ['dashboard', 'focus', 'mentor', 'stats', 'journals', 'mindmaps', 'crm', 'finance'],
    themeColor: 'synthwave',
    themeFont: 'inter',
    mentorPersona: 'stoic',
    customMentorInstruction: '',
    customJournals: [
      { id: 'gratitude', name: 'Дневник благодарности' },
      { id: 'morningPages', name: 'Утренние страницы' },
      { id: 'ideas', name: 'Банк Идей' }
    ]
  },
};