import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Course, TaskItem } from '../types/academic';
import {
  buildGoogleCalendarUrl,
  formatTanggalSingkat,
  formatWaktuRelatif,
} from '../utils/academicUtils';

interface TasksViewProps {
  tasks: TaskItem[];
  courses: Course[];
  onToggleTask: (taskId: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onEditTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onStartFocusTask: (taskId: string) => void;
  onOpenNewTask: () => void;
}

type StatusFilter = 'all' | 'active' | 'urgent' | 'completed';
type SortOption = 'due' | 'priority' | 'points';

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  courses,
  onToggleTask,
  onToggleSubtask,
  onEditTask,
  onDeleteTask,
  onStartFocusTask,
  onOpenNewTask,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('due');
  const [expandedTaskIds, setExpandedTaskIds] = useState<Record<string, boolean>>({});

  const now = new Date();
  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    const priorityRank = { tinggi: 0, sedang: 1, rendah: 2 };

    return tasks
      .filter((t) => {
        if (courseFilter !== 'all' && t.courseId !== courseFilter) return false;

        if (statusFilter === 'active' && t.completed) return false;
        if (statusFilter === 'completed' && !t.completed) return false;
        if (statusFilter === 'urgent') {
          if (t.completed) return false;
          const diffHours = (new Date(t.dueDate).getTime() - now.getTime()) / 3600000;
          if (diffHours > 48 && t.priority !== 'tinggi') return false;
        }

        if (query) {
          const courseName = courseMap.get(t.courseId)?.name.toLowerCase() ?? '';
          const matches =
            t.title.toLowerCase().includes(query) ||
            courseName.includes(query) ||
            t.category.toLowerCase().includes(query);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        if (sortBy === 'points') {
          return b.points - a.points;
        }
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }, [tasks, search, statusFilter, courseFilter, sortBy, courseMap, now]);

  const toggleExpand = (taskId: string) => {
    setExpandedTaskIds((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  return (
    <div className="space-y-6">
      {/* Toolbar & Filters */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul tugas atau mata kuliah..."
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'active', label: 'Aktif' },
                { id: 'urgent', label: 'Mendesak' },
                { id: 'completed', label: 'Selesai' },
                { id: 'all', label: 'Semua' },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter mata kuliah"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">Semua Mata Kuliah</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Urutkan tugas"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="due">Urutkan: Tenggat Terdekat</option>
            <option value="priority">Urutkan: Prioritas Tertinggi</option>
            <option value="points">Urutkan: Poin Terbesar</option>
          </select>
        </div>
      </div>

      {/* Task List */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {filteredTasks.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
              Tidak ada tugas yang cocok dengan filter ini
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Ubah kata kunci pencarian, pilih filter lain, atau tambahkan tugas kuliah baru.
            </p>
            <button
              type="button"
              onClick={onOpenNewTask}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Tugas Pertama</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTasks.map((task) => {
              const course = courseMap.get(task.courseId);
              const rel = formatWaktuRelatif(task.dueDate, now);
              const isExpanded = Boolean(expandedTaskIds[task.id]);
              const doneSubtasks = task.subtasks.filter((s) => s.completed).length;

              const priorityLabel =
                task.priority === 'tinggi'
                  ? 'Prioritas Tinggi'
                  : task.priority === 'sedang'
                  ? 'Prioritas Sedang'
                  : 'Prioritas Rendah';

              const priorityColor =
                task.priority === 'tinggi'
                  ? 'text-red-600 dark:text-red-400'
                  : task.priority === 'sedang'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400';

              const dueDateObj = new Date(task.dueDate);
              const startCalObj = new Date(dueDateObj.getTime() - task.estimatedMinutes * 60000);
              const gcalUrl = buildGoogleCalendarUrl(
                `[${task.category}] ${task.title}`,
                startCalObj,
                dueDateObj,
                `Mata Kuliah: ${course?.name ?? '-'}\n${task.notes ?? ''}`
              );

              return (
                <li key={task.id} className="px-6 py-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={task.completed ? `Batalkan selesai: ${task.title}` : `Selesaikan: ${task.title}`}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          task.completed
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500'
                            : 'border-slate-300 bg-white text-transparent hover:border-indigo-600 dark:border-slate-600 dark:bg-slate-950 dark:hover:border-indigo-400'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={`text-sm font-semibold ${
                              task.completed
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {course?.code} · {course?.name}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{task.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-medium ${priorityColor}`}>{priorityLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{task.estimatedMinutes} mnt</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-medium tabular-nums text-indigo-600 dark:text-indigo-400">
                            +{task.points} pts
                          </span>
                          {task.subtasks.length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                Checklist {doneSubtasks}/{task.subtasks.length}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pl-8 lg:justify-end lg:pl-0 shrink-0">
                      <div className="text-left lg:text-right">
                        <p className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                          {formatTanggalSingkat(task.dueDate)}
                        </p>
                        {!task.completed && (
                          <p
                            className={`font-mono text-[11px] tabular-nums ${
                              rel.status === 'overdue'
                                ? 'text-red-600 dark:text-red-400'
                                : rel.status === 'urgent'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {rel.label}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {!task.completed && (
                          <button
                            type="button"
                            onClick={() => onStartFocusTask(task.id)}
                            title="Mulai sesi fokus untuk tugas ini"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Play className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                            <span>Fokus</span>
                          </button>
                        )}

                        <a
                          href={gcalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Tambahkan tenggat ke Google Calendar"
                          aria-label={`Tambahkan ${task.title} ke Google Calendar`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <CalendarPlus className="h-4 w-4" />
                        </a>

                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          aria-label={`Edit tugas ${task.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Hapus tugas ${task.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                        {(task.subtasks.length > 0 || task.notes) && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(task.id)}
                            aria-label={isExpanded ? 'Tutup detail tugas' : 'Lihat detail tugas'}
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (task.subtasks.length > 0 || task.notes) && (
                    <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3 pl-8 dark:border-slate-800">
                      {task.notes && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {task.notes}
                        </p>
                      )}
                      {task.subtasks.length > 0 && (
                        <ul className="space-y-1.5">
                          {task.subtasks.map((st) => (
                            <li key={st.id}>
                              <button
                                type="button"
                                onClick={() => onToggleSubtask(task.id, st.id)}
                                className="flex items-center gap-2 text-left text-xs text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                              >
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                    st.completed
                                      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                                      : 'border-slate-300 dark:border-slate-600'
                                  }`}
                                >
                                  {st.completed && <Check className="h-3 w-3" />}
                                </span>
                                <span className={st.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''}>
                                  {st.title}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
