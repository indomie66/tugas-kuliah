import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarView } from './components/CalendarView';
import { DashboardOverview } from './components/DashboardOverview';
import { GamificationFocusView } from './components/GamificationFocusView';
import { ScheduleModal } from './components/ScheduleModal';
import { ScheduleView } from './components/ScheduleView';
import { Sidebar } from './components/Sidebar';
import { SmartToastBanner } from './components/SmartToastBanner';
import { TaskModal } from './components/TaskModal';
import { TasksView } from './components/TasksView';
import { TopHeader } from './components/TopHeader';
import {
  INITIAL_COURSES,
  INITIAL_SCHEDULES,
  getInitialFocusSessions,
  getInitialPointHistory,
  getInitialStudentProfile,
  getInitialTasks,
  toLocalDateString,
} from './data/initialData';
import {
  ClassScheduleItem,
  Course,
  FocusSession,
  NavView,
  PointHistoryItem,
  StudentProfile,
  TaskItem,
  ToastMessage,
} from './types/academic';
import { computeSmartReminders } from './utils/academicUtils';

const STORAGE_KEY = 'ruangkuliah_state_v1';

interface PersistedState {
  profile: StudentProfile;
  courses: Course[];
  schedules: ClassScheduleItem[];
  tasks: TaskItem[];
  focusSessions: FocusSession[];
  pointHistory: PointHistoryItem[];
  checkedInDate: string;
  darkMode: boolean;
}

function loadInitialState(): PersistedState {
  const now = new Date();
  const fallback: PersistedState = {
    profile: getInitialStudentProfile(now),
    courses: INITIAL_COURSES,
    schedules: INITIAL_SCHEDULES,
    tasks: getInitialTasks(now),
    focusSessions: getInitialFocusSessions(now),
    pointHistory: getInitialPointHistory(now),
    checkedInDate: toLocalDateString(now),
    darkMode: false,
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      profile: parsed.profile ?? fallback.profile,
      courses: parsed.courses && parsed.courses.length > 0 ? parsed.courses : fallback.courses,
      schedules: parsed.schedules ?? fallback.schedules,
      tasks: parsed.tasks ?? fallback.tasks,
      focusSessions: parsed.focusSessions ?? fallback.focusSessions,
      pointHistory: parsed.pointHistory ?? fallback.pointHistory,
      checkedInDate: parsed.checkedInDate ?? '',
      darkMode: Boolean(parsed.darkMode),
    };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());

  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState<StudentProfile>(initial.profile);
  const [courses, setCourses] = useState<Course[]>(initial.courses);
  const [schedules, setSchedules] = useState<ClassScheduleItem[]>(initial.schedules);
  const [tasks, setTasks] = useState<TaskItem[]>(initial.tasks);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>(initial.focusSessions);
  const [pointHistory, setPointHistory] = useState<PointHistoryItem[]>(initial.pointHistory);
  const [checkedInDate, setCheckedInDate] = useState<string>(initial.checkedInDate);
  const [darkMode, setDarkMode] = useState<boolean>(initial.darkMode);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [defaultTaskCourseId, setDefaultTaskCourseId] = useState<string | undefined>(undefined);
  const [defaultTaskDateStr, setDefaultTaskDateStr] = useState<string | undefined>(undefined);

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedFocusTaskId, setSelectedFocusTaskId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Persist to localStorage
  useEffect(() => {
    const stateToSave: PersistedState = {
      profile,
      courses,
      schedules,
      tasks,
      focusSessions,
      pointHistory,
      checkedInDate,
      darkMode,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, courses, schedules, tasks, focusSessions, pointHistory, checkedInDate, darkMode]);

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const totalPoints = useMemo(
    () => pointHistory.reduce((sum, item) => sum + item.points, 0),
    [pointHistory]
  );

  const smartReminders = useMemo(
    () => computeSmartReminders(tasks, schedules, courses, new Date()),
    [tasks, schedules, courses]
  );

  const pendingTaskCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  const urgentReminderCount = useMemo(
    () => smartReminders.filter((r) => r.severity === 'critical').length,
    [smartReminders]
  );

  const todayStr = toLocalDateString(new Date());
  const checkedInToday = checkedInDate === todayStr;

  const handleToggleTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;

    const now = new Date();
    const markingDone = !target.completed;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: markingDone,
              completedAt: markingDone ? now.toISOString() : undefined,
            }
          : t
      )
    );

    if (markingDone) {
      const isEarly = new Date(target.dueDate).getTime() - now.getTime() >= 24 * 3600 * 1000;
      const newEntries: PointHistoryItem[] = [
        {
          id: `pt-${Date.now()}`,
          label: `Tugas Selesai: ${target.title}`,
          points: target.points,
          type: 'task',
          timestamp: now.toISOString(),
        },
      ];

      if (isEarly) {
        newEntries.push({
          id: `pt-early-${Date.now() + 1}`,
          label: `Bonus Anti-SKS (>24 jam sebelum tenggat)`,
          points: 20,
          type: 'early',
          timestamp: now.toISOString(),
        });
      }

      setPointHistory((prev) => [...newEntries, ...prev]);

      const totalEarned = target.points + (isEarly ? 20 : 0);
      pushToast(
        `Tugas selesai! +${totalEarned} poin`,
        isEarly
          ? `Termasuk bonus +20 poin karena diselesaikan lebih awal.`
          : target.title,
        'success'
      );
    } else {
      pushToast('Status tugas dikembalikan ke aktif', target.title, 'info');
    }
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((st) =>
                st.id === subtaskId ? { ...st, completed: !st.completed } : st
              ),
            }
          : t
      )
    );
  };

  const handleSaveTask = (
    data: Omit<TaskItem, 'id' | 'completed' | 'completedAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setTasks((prev) =>
        prev.map((t) => (t.id === existingId ? { ...t, ...data } : t))
      );
      pushToast('Perubahan tugas disimpan', data.title, 'success');
    } else {
      const newTask: TaskItem = {
        ...data,
        id: `tsk-${Date.now()}`,
        completed: false,
      };
      setTasks((prev) => [newTask, ...prev]);
      pushToast('Tugas baru ditambahkan', `${data.title} (+${data.points} pts)`, 'success');
    }
  };

  const handleDeleteTask = (taskId: string) => {
    const target = tasks.find((t) => t.id === taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (target) {
      pushToast('Tugas dihapus', target.title, 'info');
    }
  };

  const handleSnoozeReminder = (taskId: string) => {
    const snoozeUntil = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, snoozedUntil: snoozeUntil } : t))
    );
    pushToast('Pengingat ditunda 2 jam', 'Pengingat pintar akan muncul kembali setelah 2 jam.', 'info');
  };

  const handleStartFocusTask = (taskId: string) => {
    setSelectedFocusTaskId(taskId);
    setActiveView('rewards');
  };

  const handleCompleteFocusSession = useCallback(
    (taskId: string | undefined, taskTitle: string, durationMinutes: number) => {
      const now = new Date();
      const session: FocusSession = {
        id: `foc-${Date.now()}`,
        taskId,
        taskTitle,
        durationMinutes,
        pointsEarned: 15,
        completedAt: now.toISOString(),
      };
      setFocusSessions((prev) => [session, ...prev]);
      setPointHistory((prev) => [
        {
          id: `pt-foc-${Date.now()}`,
          label: `Sesi Fokus ${durationMinutes} menit: ${taskTitle}`,
          points: 15,
          type: 'focus',
          timestamp: now.toISOString(),
        },
        ...prev,
      ]);
      pushToast('Sesi fokus selesai! +15 poin', `Fokus pada: ${taskTitle}`, 'success');
    },
    [pushToast]
  );

  const handleSaveSchedule = (
    scheduleData: Omit<ClassScheduleItem, 'id'>,
    newCourse?: Omit<Course, 'id'>
  ) => {
    let targetCourseId = scheduleData.courseId;
    if (newCourse) {
      targetCourseId = `crs-${Date.now()}`;
      setCourses((prev) => [...prev, { ...newCourse, id: targetCourseId }]);
    }

    const created: ClassScheduleItem = {
      ...scheduleData,
      id: `sch-${Date.now()}`,
      courseId: targetCourseId,
    };
    setSchedules((prev) => [...prev, created]);
    pushToast('Jadwal kuliah ditambahkan', `${created.startTime}–${created.endTime} · ${created.room}`, 'success');
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    setSchedules((prev) => prev.filter((s) => s.id !== scheduleId));
    pushToast('Sesi jadwal dihapus', undefined, 'info');
  };

  const handleToggleBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      pushToast(
        'Notifikasi browser tidak didukung',
        'Pengingat pintar tetap aktif langsung di dalam dasbor.',
        'warning'
      );
      return;
    }

    if (profile.browserNotificationsEnabled) {
      setProfile((prev) => ({ ...prev, browserNotificationsEnabled: false }));
      pushToast('Notifikasi browser dinonaktifkan', undefined, 'info');
      return;
    }

    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      setProfile((prev) => ({ ...prev, browserNotificationsEnabled: true }));
      new Notification('RuangKuliah — Pengingat Pintar Aktif', {
        body: `Kamu memiliki ${urgentReminderCount} pengingat prioritas hari ini.`,
      });
      pushToast('Notifikasi browser diaktifkan', 'Pengingat tenggat akan dikirim ke perangkatmu.', 'success');
    } else {
      pushToast(
        'Izin notifikasi ditolak browser',
        'Aktifkan izin notifikasi di pengaturan situs atau gunakan pengingat dalam aplikasi.',
        'warning'
      );
    }
  };

  const handleClaimDailyCheckIn = () => {
    if (checkedInToday) return;
    const now = new Date();
    const nextStreak = profile.streakDays + 1;
    setCheckedInDate(todayStr);
    setProfile((prev) => ({
      ...prev,
      streakDays: nextStreak,
      lastCheckInDate: todayStr,
    }));
    setPointHistory((prev) => [
      {
        id: `pt-chk-${Date.now()}`,
        label: `Check-in Produktivitas Harian (Streak Hari ke-${nextStreak})`,
        points: 15,
        type: 'streak',
        timestamp: now.toISOString(),
      },
      ...prev,
    ]);
    pushToast(`Streak Hari ke-${nextStreak}! +15 poin`, 'Konsistensi harianmu terjaga.', 'success');
  };

  const handleImportTasksFromICS = (
    events: { summary: string; startIso: string; description?: string }[]
  ) => {
    const defaultCourseId = courses[0]?.id ?? 'crs-asd';
    const importedTasks: TaskItem[] = events.slice(0, 15).map((ev, idx) => ({
      id: `tsk-ics-${Date.now()}-${idx}`,
      title: ev.summary,
      courseId: defaultCourseId,
      category: 'Tugas',
      priority: 'sedang',
      dueDate: ev.startIso,
      estimatedMinutes: 45,
      points: 55,
      completed: false,
      notes: ev.description,
      subtasks: [],
      reminderMinutesBefore: 60,
    }));

    setTasks((prev) => [...importedTasks, ...prev]);
    pushToast(
      `${importedTasks.length} jadwal/tugas berhasil diimpor`,
      'Acara dari file .ics telah masuk ke kalender dan daftar tugas.',
      'success'
    );
  };

  const openNewTaskModal = (courseId?: string, dateStr?: string) => {
    setEditingTask(null);
    setDefaultTaskCourseId(courseId);
    setDefaultTaskDateStr(dateStr);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: TaskItem) => {
    setEditingTask(task);
    setDefaultTaskCourseId(undefined);
    setDefaultTaskDateStr(undefined);
    setTaskModalOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        profile={profile}
        totalPoints={totalPoints}
        pendingTaskCount={pendingTaskCount}
        urgentReminderCount={urgentReminderCount}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          activeView={activeView}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenNewTask={() => openNewTaskModal()}
        />

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-8">
          {activeView === 'dashboard' && (
            <DashboardOverview
              profile={profile}
              courses={courses}
              schedules={schedules}
              tasks={tasks}
              reminders={smartReminders}
              focusSessions={focusSessions}
              pointHistory={pointHistory}
              totalPoints={totalPoints}
              onToggleTask={handleToggleTask}
              onSnoozeReminder={handleSnoozeReminder}
              onStartFocusTask={handleStartFocusTask}
              onNavigate={setActiveView}
              onToggleBrowserNotifications={handleToggleBrowserNotifications}
              onClaimDailyCheckIn={handleClaimDailyCheckIn}
              checkedInToday={checkedInToday}
            />
          )}

          {activeView === 'tasks' && (
            <TasksView
              tasks={tasks}
              courses={courses}
              onToggleTask={handleToggleTask}
              onToggleSubtask={handleToggleSubtask}
              onEditTask={openEditTaskModal}
              onDeleteTask={handleDeleteTask}
              onStartFocusTask={handleStartFocusTask}
              onOpenNewTask={() => openNewTaskModal()}
            />
          )}

          {activeView === 'schedule' && (
            <ScheduleView
              courses={courses}
              schedules={schedules}
              tasks={tasks}
              onOpenNewSchedule={() => setScheduleModalOpen(true)}
              onDeleteSchedule={handleDeleteSchedule}
              onAddTaskForCourse={(courseId) => openNewTaskModal(courseId)}
            />
          )}

          {activeView === 'calendar' && (
            <CalendarView
              courses={courses}
              schedules={schedules}
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onAddTaskOnDate={(dateStr) => openNewTaskModal(undefined, dateStr)}
              onImportTasksFromICS={handleImportTasksFromICS}
              onNotify={(title, detail) => pushToast(title, detail, 'success')}
            />
          )}

          {activeView === 'rewards' && (
            <GamificationFocusView
              profile={profile}
              tasks={tasks}
              focusSessions={focusSessions}
              pointHistory={pointHistory}
              totalPoints={totalPoints}
              selectedFocusTaskId={selectedFocusTaskId}
              onSelectFocusTask={setSelectedFocusTaskId}
              onCompleteFocusSession={handleCompleteFocusSession}
            />
          )}
        </main>
      </div>

      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        courses={courses}
        editingTask={editingTask}
        defaultCourseId={defaultTaskCourseId}
        defaultDateStr={defaultTaskDateStr}
      />

      <ScheduleModal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        courses={courses}
        onSaveSchedule={handleSaveSchedule}
      />

      <SmartToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
