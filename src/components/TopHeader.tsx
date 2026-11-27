import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { NavView } from '../types/academic';

interface TopHeaderProps {
  activeView: NavView;
  onOpenMobileMenu: () => void;
  onOpenNewTask: () => void;
}

const VIEW_BREADCRUMBS: Record<NavView, string> = {
  dashboard: 'Ringkasan Harian',
  tasks: 'Daftar Tugas Harian',
  schedule: 'Jadwal Kuliah Mingguan',
  calendar: 'Kalender & Sinkronisasi',
  rewards: 'Sesi Fokus & Sistem Poin',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeView,
  onOpenMobileMenu,
  onOpenNewTask,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-8 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden font-medium text-slate-400 sm:inline whitespace-nowrap dark:text-slate-500">
            RuangKuliah
          </span>
          <span aria-hidden="true" className="hidden text-slate-300 sm:inline dark:text-slate-700">
            /
          </span>
          <h1 className="truncate font-semibold text-slate-900 dark:text-white">
            {VIEW_BREADCRUMBS[activeView]}
          </h1>
        </div>
      </div>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onOpenNewTask}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-600"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Tugas</span>
        </button>
      </div>
    </header>
  );
};
