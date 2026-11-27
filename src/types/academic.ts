export type NavView = 'dashboard' | 'tasks' | 'schedule' | 'calendar' | 'rewards';

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6; // 1 = Senin ... 6 = Sabtu

export type TaskPriority = 'rendah' | 'sedang' | 'tinggi';

export type TaskCategory = 'Tugas' | 'Kuis' | 'Proyek' | 'Praktikum' | 'Ujian';

export interface Course {
  id: string;
  code: string;
  name: string;
  lecturer: string;
  sks: number;
  color: string; // Hex color for subtle indicator bar
}

export interface ClassScheduleItem {
  id: string;
  courseId: string;
  dayOfWeek: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  room: string;
  type: 'Kuliah' | 'Praktikum' | 'Asistensi';
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  courseId: string;
  category: TaskCategory;
  priority: TaskPriority;
  dueDate: string; // ISO string YYYY-MM-DDTHH:mm
  estimatedMinutes: number;
  points: number;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  subtasks: SubTask[];
  reminderMinutesBefore: number;
  snoozedUntil?: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle: string;
  durationMinutes: number;
  pointsEarned: number;
  completedAt: string;
}

export interface PointHistoryItem {
  id: string;
  label: string;
  points: number;
  type: 'task' | 'focus' | 'streak' | 'early';
  timestamp: string;
}

export interface SmartReminder {
  id: string;
  kind: 'overdue' | 'urgent_task' | 'upcoming_task' | 'upcoming_class' | 'conflict';
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  actionLabel: string;
  taskId?: string;
  courseId?: string;
  dueTimestamp: number;
}

export interface StudentProfile {
  name: string;
  major: string;
  semester: number;
  dailyTaskGoal: number;
  streakDays: number;
  lastCheckInDate: string; // YYYY-MM-DD
  browserNotificationsEnabled: boolean;
  defaultReminderMinutes: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'info' | 'warning';
}
