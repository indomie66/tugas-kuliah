import React, { useState } from 'react';
import {
  Award,
  Calendar,
  CheckSquare,
  Clock,
  LayoutDashboard,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { NavView, StudentProfile } from '../types/academic';
import { getLevelInfo } from '../utils/academicUtils';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  profile: StudentProfile;
  totalPoints: number;
  pendingTaskCount: number;
  urgentReminderCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavView; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tugas Harian', icon: CheckSquare },
  { id: 'schedule', label: 'Jadwal Kuliah', icon: Clock },
  { id: 'calendar', label: 'Kalender', icon: Calendar },
  { id: 'rewards', label: 'Fokus & Poin', icon: Award },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  profile,
  totalPoints,
  pendingTaskCount,
  urgentReminderCount,
  darkMode,
  onToggleDarkMode,
  mobileOpen,
  onCloseMobile,
}) => {
  const [imgError, setImgError] = useState(false);
  const levelInfo = getLevelInfo(totalPoints);

  const initials = profile.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const content = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5 dark:bg-slate-900">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => {
              onSelectView('dashboard');
              onCloseMobile();
            }}
            className="text-left text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-white"
          >
            RuangKuliah
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu navigasi"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Navigasi utama" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const countText =
              item.id === 'tasks' && pendingTaskCount > 0
                ? String(pendingTaskCount)
                : item.id === 'dashboard' && urgentReminderCount > 0
                ? String(urgentReminderCount)
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {countText && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {countText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="px-2">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Level {levelInfo.level} · {levelInfo.title}</span>
            <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
              {totalPoints} pts
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
              style={{ width: `${levelInfo.percent}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {levelInfo.nextTier
              ? `${levelInfo.pointsToNext} poin lagi ke Level ${levelInfo.nextTier.level}`
              : 'Level tertinggi tercapai'}
          </p>
        </div>

        <div className="flex items-center gap-3 px-2">
          {!imgError ? (
            <img
              src="/src/assets/images/avatar_mahasiswa_1795768323586.jpg"
              alt={`Foto profil ${profile.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-10 w-10 shrink-0 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-semibold text-white">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
              {profile.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {profile.major} · Smt {profile.semester}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-2">
            {darkMode ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-slate-500" />}
            <span>{darkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
          </span>
          <span className="font-mono text-slate-400 dark:text-slate-500">
            {darkMode ? 'Gelap' : 'Terang'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 border-r border-slate-200 shadow-xl dark:border-slate-800">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};
