import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Flame, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { LEVEL_TIERS } from '../data/initialData';
import { FocusSession, PointHistoryItem, StudentProfile, TaskItem } from '../types/academic';
import { computeAchievements, formatTanggalSingkat, getLevelInfo } from '../utils/academicUtils';

interface GamificationFocusViewProps {
  profile: StudentProfile;
  tasks: TaskItem[];
  focusSessions: FocusSession[];
  pointHistory: PointHistoryItem[];
  totalPoints: number;
  selectedFocusTaskId: string | null;
  onSelectFocusTask: (taskId: string | null) => void;
  onCompleteFocusSession: (taskId: string | undefined, taskTitle: string, durationMinutes: number) => void;
}

type TimerMode = 'focus' | 'short_break' | 'long_break';

const MODE_DURATIONS: Record<TimerMode, number> = {
  focus: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60,
};

export const GamificationFocusView: React.FC<GamificationFocusViewProps> = ({
  profile,
  tasks,
  focusSessions,
  pointHistory,
  totalPoints,
  selectedFocusTaskId,
  onSelectFocusTask,
  onCompleteFocusSession,
}) => {
  const [mode, setMode] = useState<TimerMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(MODE_DURATIONS.focus);
  const [isRunning, setIsRunning] = useState(false);

  const pendingTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);

  const activeTask = useMemo(
    () => pendingTasks.find((t) => t.id === selectedFocusTaskId) ?? pendingTasks[0] ?? null,
    [pendingTasks, selectedFocusTaskId]
  );

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (mode === 'focus') {
            onCompleteFocusSession(
              activeTask?.id,
              activeTask?.title ?? 'Belajar Mandiri',
              25
            );
          }
          return MODE_DURATIONS[mode];
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, mode, activeTask, onCompleteFocusSession]);

  const switchMode = (newMode: TimerMode) => {
    setIsRunning(false);
    setMode(newMode);
    setSecondsLeft(MODE_DURATIONS[newMode]);
  };

  const handleManualCompleteFocus = () => {
    setIsRunning(false);
    const elapsedSeconds = MODE_DURATIONS.focus - secondsLeft;
    const loggedMinutes = Math.max(5, Math.round(elapsedSeconds / 60) || 25);
    onCompleteFocusSession(
      activeTask?.id,
      activeTask?.title ?? 'Belajar Mandiri',
      loggedMinutes
    );
    setSecondsLeft(MODE_DURATIONS[mode]);
  };

  const totalDuration = MODE_DURATIONS[mode];
  const progressPct = Math.round(((totalDuration - secondsLeft) / totalDuration) * 100);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const circumference = 2 * Math.PI * 54;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const levelInfo = getLevelInfo(totalPoints);
  const achievements = useMemo(
    () => computeAchievements(tasks, focusSessions, profile.streakDays, totalPoints),
    [tasks, focusSessions, profile.streakDays, totalPoints]
  );

  const totalFocusMinutes = focusSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  return (
    <div className="space-y-6">
      {/* Focus Timer + Level Card */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Pomodoro Study Timer */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Timer Fokus Belajar
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Selesaikan 1 blok fokus untuk meraih +15 poin produktivitas.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'focus', label: 'Fokus 25m' },
                { id: 'short_break', label: 'Jeda 5m' },
                { id: 'long_break', label: 'Jeda 15m' },
              ] as { id: TimerMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => switchMode(m.id)}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  mode === m.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="my-6 flex flex-col items-center">
            <div className="relative h-44 w-44">
              <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="64"
                  cy="64"
                  r="54"
                  fill="none"
                  stroke={mode === 'focus' ? '#4F46E5' : '#0D9488'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {mins}:{secs}
                </span>
                <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {mode === 'focus' ? 'Sesi Fokus' : 'Waktu Istirahat'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="focus-task-select" className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Tugas yang Sedang Dikerjakan
              </label>
              <select
                id="focus-task-select"
                value={activeTask?.id ?? ''}
                onChange={(e) => onSelectFocusTask(e.target.value || null)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                {pendingTasks.length === 0 ? (
                  <option value="">Belajar Mandiri (Tidak ada tugas aktif)</option>
                ) : (
                  pendingTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsRunning((r) => !r)}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
              >
                {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{isRunning ? 'Jeda' : 'Mulai Timer'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(MODE_DURATIONS[mode]);
                }}
                aria-label="Reset timer"
                className="flex min-h-[42px] w-[42px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              {mode === 'focus' && (
                <button
                  type="button"
                  onClick={handleManualCompleteFocus}
                  className="min-h-[42px] rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-100 whitespace-nowrap dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  Selesai & Klaim +15 pts
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Points, Level Roadmap & Achievements */}
        <section className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Status Produktivitas Mahasiswa
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                  Level {levelInfo.level}: {levelInfo.title}
                </h2>
              </div>
              <div className="text-left sm:text-right">
                <p className="font-mono text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                  {totalPoints} pts
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {focusSessions.length} sesi fokus · {totalFocusMinutes} menit total
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Progres Level {levelInfo.level}</span>
                <span className="font-mono tabular-nums">
                  {levelInfo.percent}%
                  {levelInfo.nextTier ? ` · ${levelInfo.pointsToNext} poin lagi` : ''}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
                  style={{ width: `${levelInfo.percent}%` }}
                />
              </div>

              <div className="mt-4 grid grid-cols-5 gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                {LEVEL_TIERS.map((tier) => {
                  const reached = totalPoints >= tier.minPoints;
                  return (
                    <div key={tier.level} className="space-y-0.5">
                      <p
                        className={`font-mono text-[11px] font-semibold tabular-nums ${
                          reached ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-600'
                        }`}
                      >
                        Lv.{tier.level}
                      </p>
                      <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                        {tier.title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Lencana Pencapaian Akademik
            </h3>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {achievements.map((ach) => {
                const pct = Math.round((ach.current / ach.target) * 100);
                return (
                  <div key={ach.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <Award
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          ach.unlocked
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {ach.title}
                          {ach.unlocked && (
                            <span className="ml-2 font-normal text-emerald-600 dark:text-emerald-400">
                              · Tercapai
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {ach.description}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs font-medium tabular-nums text-slate-700 dark:text-slate-200">
                        {ach.current}/{ach.target}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                        {pct}%
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Point History Ledger */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Riwayat Perolehan Poin
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Catatan transparan setiap tugas selesai, bonus anti-SKS, sesi fokus, dan streak harian.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
            <Flame className="h-4 w-4 text-amber-500" />
            {profile.streakDays} hari streak
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3">Aktivitas</th>
                <th className="px-6 py-3">Kategori</th>
                <th className="px-6 py-3">Waktu</th>
                <th className="px-6 py-3 text-right">Poin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pointHistory.slice(0, 12).map((entry) => {
                const typeLabel =
                  entry.type === 'task'
                    ? 'Tugas Selesai'
                    : entry.type === 'early'
                    ? 'Bonus Tepat Waktu'
                    : entry.type === 'focus'
                    ? 'Sesi Fokus'
                    : 'Streak Harian';

                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                      <span className="inline-flex items-center gap-2">
                        {entry.type === 'task' || entry.type === 'early' ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Sparkles className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        )}
                        {entry.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {typeLabel}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {formatTanggalSingkat(entry.timestamp)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      +{entry.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
