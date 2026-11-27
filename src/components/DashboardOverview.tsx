import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  Sparkles,
} from 'lucide-react';
import { MOTIVATION_QUOTES } from '../data/initialData';
import {
  ClassScheduleItem,
  Course,
  FocusSession,
  NavView,
  PointHistoryItem,
  SmartReminder,
  StudentProfile,
  TaskItem,
} from '../types/academic';
import {
  DAY_NAMES,
  SHORT_DAY_NAMES,
  formatTanggalPenuh,
  formatWaktuRelatif,
  jsDayToAcademicDay,
} from '../utils/academicUtils';

interface DashboardOverviewProps {
  profile: StudentProfile;
  courses: Course[];
  schedules: ClassScheduleItem[];
  tasks: TaskItem[];
  reminders: SmartReminder[];
  focusSessions: FocusSession[];
  pointHistory: PointHistoryItem[];
  totalPoints: number;
  onToggleTask: (taskId: string) => void;
  onSnoozeReminder: (taskId: string) => void;
  onStartFocusTask: (taskId: string) => void;
  onNavigate: (view: NavView) => void;
  onToggleBrowserNotifications: () => void;
  onClaimDailyCheckIn: () => void;
  checkedInToday: boolean;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  profile,
  courses,
  schedules,
  tasks,
  reminders,
  focusSessions,
  pointHistory,
  totalPoints,
  onToggleTask,
  onSnoozeReminder,
  onStartFocusTask,
  onNavigate,
  onToggleBrowserNotifications,
  onClaimDailyCheckIn,
  checkedInToday,
}) => {
  const [chartMetric, setChartMetric] = useState<'tasks' | 'points'>('tasks');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const now = new Date();
  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const completedTasks = tasks.filter((t) => t.completed);
  const pendingTasks = tasks.filter((t) => !t.completed);
  const urgentTasks = pendingTasks.filter((t) => {
    const diffHours = (new Date(t.dueDate).getTime() - now.getTime()) / 3600000;
    return diffHours <= 24;
  });
  const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  // Daily motivational quote deterministic by day of year
  const quoteIndex = (now.getDate() + now.getMonth()) % MOTIVATION_QUOTES.length;
  const dailyQuote = MOTIVATION_QUOTES[quoteIndex];

  // Today's classes
  const todayAcademic = jsDayToAcademicDay(now.getDay());
  const todayClasses = useMemo(() => {
    if (!todayAcademic) return [];
    return schedules
      .filter((s) => s.dayOfWeek === todayAcademic)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [schedules, todayAcademic]);

  // 7-day progress data (last 6 days + today)
  const weeklyChartData = useMemo(() => {
    const days: {
      label: string;
      fullDate: string;
      tasksCount: number;
      pointsCount: number;
      isToday: boolean;
    }[] = [];

    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date(now);
      d.setDate(now.getDate() + offset);
      const y = d.getFullYear();
      const m = d.getMonth();
      const dateNum = d.getDate();

      const dayTasks = completedTasks.filter((t) => {
        if (!t.completedAt) return false;
        const cd = new Date(t.completedAt);
        return cd.getFullYear() === y && cd.getMonth() === m && cd.getDate() === dateNum;
      }).length;

      const dayPoints = pointHistory
        .filter((p) => {
          const pd = new Date(p.timestamp);
          return pd.getFullYear() === y && pd.getMonth() === m && pd.getDate() === dateNum;
        })
        .reduce((acc, p) => acc + p.points, 0);

      days.push({
        label: SHORT_DAY_NAMES[d.getDay()],
        fullDate: `${dateNum}/${m + 1}`,
        tasksCount: dayTasks,
        pointsCount: dayPoints,
        isToday: offset === 0,
      });
    }
    return days;
  }, [completedTasks, pointHistory, now]);

  const maxBarValue = useMemo(() => {
    const values = weeklyChartData.map((d) => (chartMetric === 'tasks' ? d.tasksCount : d.pointsCount));
    return Math.max(chartMetric === 'tasks' ? 3 : 100, ...values);
  }, [weeklyChartData, chartMetric]);

  // Course workload breakdown
  const courseProgress = useMemo(() => {
    return courses.map((course) => {
      const courseTasks = tasks.filter((t) => t.courseId === course.id);
      const done = courseTasks.filter((t) => t.completed).length;
      const total = courseTasks.length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 100;
      return { course, done, total, pct };
    });
  }, [courses, tasks]);

  // Donut distribution data
  const overdueCount = pendingTasks.filter((t) => new Date(t.dueDate).getTime() < now.getTime()).length;
  const dueSoonCount = pendingTasks.filter((t) => {
    const diff = new Date(t.dueDate).getTime() - now.getTime();
    return diff >= 0 && diff <= 48 * 3600 * 1000;
  }).length;
  const scheduledCount = Math.max(0, pendingTasks.length - overdueCount - dueSoonCount);
  const totalForDonut = Math.max(1, tasks.length);

  const donutSegments = [
    { label: 'Selesai', count: completedTasks.length, color: '#16A34A' },
    { label: 'Terjadwal', count: scheduledCount, color: '#4F46E5' },
    { label: 'Tenggat Dekat', count: dueSoonCount, color: '#D97706' },
    { label: 'Terlewat', count: overdueCount, color: '#DC2626' },
  ];

  // Focus minutes today
  const focusMinutesToday = focusSessions
    .filter((s) => new Date(s.completedAt).toDateString() === now.toDateString())
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      {/* Motivational Greeting & Daily Check-in */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formatTanggalPenuh(now)} · {profile.major} Semester {profile.semester}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 text-balance dark:text-white">
            Halo, {profile.name.split(' ')[0]}. Terus jaga ritme belajarmu hari ini.
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            “{dailyQuote.quote}” <span className="text-slate-400 dark:text-slate-500">— {dailyQuote.author}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onClaimDailyCheckIn}
            disabled={checkedInToday}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 ${
              checkedInToday
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 cursor-default dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {checkedInToday ? (
              <>
                <Check className="h-4 w-4" />
                <span>Check-in Hari Ini (+15 pts)</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>Klaim Check-in Harian (+15 pts)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('rewards')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Play className="h-4 w-4" />
            <span>Mulai Sesi Fokus</span>
          </button>
        </div>
      </section>

      {/* 4-Column Tabular KPI Strip */}
      <section aria-label="Ringkasan metrik akademik" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Progres Tugas</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {completionRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {completedTasks.length} dari {tasks.length} tugas selesai
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Tenggat &le; 24 Jam</span>
            <AlertTriangle className={`h-4 w-4 ${urgentTasks.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}`} />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {urgentTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {pendingTasks.length} total tugas aktif tersisa
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Poin Produktivitas</span>
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {totalPoints}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {focusMinutesToday} menit fokus tercatat hari ini
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Streak Belajar Aktif</span>
            <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {profile.streakDays} hari
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Target harian {profile.dailyTaskGoal} tugas/hari
          </p>
        </div>
      </section>

      {/* Smart Reminders Panel */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Pengingat Pintar & Prioritas Otomatis
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Mendeteksi tenggat terdekat, tugas berprioritas tinggi, dan kelas yang akan dimulai.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleBrowserNotifications}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {profile.browserNotificationsEnabled ? (
              <>
                <BellRing className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Notifikasi Browser Aktif</span>
              </>
            ) : (
              <>
                <Bell className="h-3.5 w-3.5 text-slate-500" />
                <span>Aktifkan Notifikasi Browser</span>
              </>
            )}
          </button>
        </div>

        {reminders.length === 0 ? (
          <div className="px-6 py-8 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Semua tenggat terkendali
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Tidak ada pengingat mendesak saat ini. Gunakan waktu luang untuk mencicil tugas minggu depan.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {reminders.slice(0, 4).map((rem) => {
              const severityLabel =
                rem.severity === 'critical'
                  ? 'Mendesak'
                  : rem.severity === 'warning'
                  ? 'Perhatian'
                  : 'Info Kelas';
              const severityTextClass =
                rem.severity === 'critical'
                  ? 'text-red-600 dark:text-red-400'
                  : rem.severity === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-indigo-600 dark:text-indigo-400';

              return (
                <li
                  key={rem.id}
                  className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`font-semibold ${severityTextClass}`}>{severityLabel}</span>
                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                      <span className="font-medium text-slate-900 dark:text-white truncate">{rem.title}</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{rem.message}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {rem.taskId && (
                      <button
                        type="button"
                        onClick={() => onSnoozeReminder(rem.taskId!)}
                        className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        Tunda 2j
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (rem.kind === 'overdue' && rem.taskId) {
                          onToggleTask(rem.taskId);
                        } else if (rem.taskId) {
                          onStartFocusTask(rem.taskId);
                        } else {
                          onNavigate('schedule');
                        }
                      }}
                      className="min-h-[36px] rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
                    >
                      {rem.actionLabel}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Progress Visualization Charts */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 7-Day Interactive Bar Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Grafik Aktivitas 7 Hari Terakhir
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Pantau konsistensi penyelesaian tugas dan perolehan poin harian.
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setChartMetric('tasks')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMetric === 'tasks'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Tugas Selesai
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('points')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  chartMetric === 'points'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Poin Harian
              </button>
            </div>
          </div>

          <div className="mt-6">
            <div className="grid h-52 grid-cols-7 items-end gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
              {weeklyChartData.map((day, idx) => {
                const value = chartMetric === 'tasks' ? day.tasksCount : day.pointsCount;
                const heightPct = Math.max(value > 0 ? 12 : 4, Math.round((value / maxBarValue) * 100));
                const isHovered = hoveredBarIndex === idx;

                return (
                  <div
                    key={day.fullDate}
                    onMouseEnter={() => setHoveredBarIndex(idx)}
                    onMouseLeave={() => setHoveredBarIndex(null)}
                    className="relative flex h-full flex-col items-center justify-end"
                  >
                    {isHovered && (
                      <div className="absolute -top-8 z-10 rounded-md bg-slate-900 px-2 py-1 font-mono text-[11px] text-white whitespace-nowrap shadow-sm dark:bg-slate-100 dark:text-slate-900">
                        {value} {chartMetric === 'tasks' ? 'tugas' : 'pts'}
                      </div>
                    )}
                    <span className="mb-1.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      {value > 0 ? value : ''}
                    </span>
                    <div className="flex w-full max-w-[44px] flex-1 items-end">
                      <div
                        className={`w-full rounded-t-md transition-all duration-200 ${
                          value === 0
                            ? 'bg-slate-100 dark:bg-slate-800'
                            : day.isToday
                            ? 'bg-indigo-600 dark:bg-indigo-500'
                            : 'bg-indigo-300 hover:bg-indigo-400 dark:bg-indigo-800 dark:hover:bg-indigo-700'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-3 text-center">
              {weeklyChartData.map((day) => (
                <div key={day.fullDate} className="space-y-0.5">
                  <p
                    className={`text-xs font-medium ${
                      day.isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {day.isToday ? 'Hari Ini' : day.label}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                    {day.fullDate}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Status Donut + Course Progress */}
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Distribusi Status Tugas
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Proporsi seluruh tugas aktif dan selesai semester ini.
            </p>

            <div className="mt-5 flex items-center gap-6">
              {/* SVG Donut */}
              <div className="relative h-32 w-32 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="12"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  {(() => {
                    const circumference = 2 * Math.PI * 38;
                    let cumulativeOffset = 0;
                    return donutSegments.map((seg) => {
                      if (seg.count === 0) return null;
                      const segLength = (seg.count / totalForDonut) * circumference;
                      const dashArray = `${segLength} ${circumference - segLength}`;
                      const dashOffset = -cumulativeOffset;
                      cumulativeOffset += segLength;
                      return (
                        <circle
                          key={seg.label}
                          cx="50"
                          cy="50"
                          r="38"
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="12"
                          strokeDasharray={dashArray}
                          strokeDashoffset={dashOffset}
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {completionRate}%
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Selesai</span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5">
                {donutSegments.map((seg) => {
                  const pct = Math.round((seg.count / totalForDonut) * 100);
                  return (
                    <div key={seg.label} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-xs"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span>{seg.label}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {seg.count} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Progres per Mata Kuliah
            </h4>
            <div className="mt-3 space-y-3">
              {courseProgress.map(({ course, done, total, pct }) => (
                <div key={course.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                      {course.code} · {course.name}
                    </span>
                    <span className="ml-2 font-mono tabular-nums text-slate-500 shrink-0 dark:text-slate-400">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: course.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Today's Classes + Upcoming Priority Tasks */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Jadwal Kuliah Hari Ini
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {todayAcademic ? DAY_NAMES[todayAcademic] : 'Hari Minggu (Libur Kuliah)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs font-medium text-indigo-600 hover:underline whitespace-nowrap dark:text-indigo-400"
            >
              Semua Jadwal
            </button>
          </div>

          {todayClasses.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <Clock className="mx-auto h-6 w-6 text-slate-300 dark:text-slate-700" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Tidak ada jadwal kelas hari ini
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Gunakan hari ini untuk fokus menyelesaikan tugas atau istirahat.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {todayClasses.map((cls) => {
                const course = courseMap.get(cls.courseId);
                return (
                  <li key={cls.id} className="flex items-center justify-between gap-4 px-6 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {course?.name ?? 'Mata Kuliah'}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {cls.type} · {cls.room} · {course?.lecturer}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-medium tabular-nums text-slate-700 whitespace-nowrap shrink-0 dark:text-slate-200">
                      {cls.startTime}–{cls.endTime}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Tugas Terdekat
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Centang untuk langsung mengklaim poin produktivitas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-medium text-indigo-600 hover:underline whitespace-nowrap dark:text-indigo-400"
            >
              Kelola Tugas
            </button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Semua tugas sudah selesai!
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tambah tugas baru jika ada penugasan terbaru dari dosen.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingTasks
                .slice()
                .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
                .slice(0, 4)
                .map((task) => {
                  const course = courseMap.get(task.courseId);
                  const rel = formatWaktuRelatif(task.dueDate, now);
                  const relColor =
                    rel.status === 'overdue'
                      ? 'text-red-600 dark:text-red-400'
                      : rel.status === 'urgent'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-500 dark:text-slate-400';

                  return (
                    <li key={task.id} className="flex items-center justify-between gap-4 px-6 py-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task.id)}
                          aria-label={`Tandai selesai: ${task.title}`}
                          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-300 text-transparent transition-colors hover:border-indigo-600 dark:border-slate-600 dark:hover:border-indigo-400"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                            {task.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {course?.code} · {task.category} · +{task.points} pts
                          </p>
                        </div>
                      </div>
                      <span className={`font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 ${relColor}`}>
                        {rel.label}
                      </span>
                    </li>
                  );
                })}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
};
