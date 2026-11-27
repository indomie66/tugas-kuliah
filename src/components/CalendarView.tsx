import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Upload,
} from 'lucide-react';
import { toLocalDateString } from '../data/initialData';
import { ClassScheduleItem, Course, TaskItem } from '../types/academic';
import {
  MONTH_NAMES,
  buildGoogleCalendarUrl,
  generateICSContent,
  jsDayToAcademicDay,
  parseICSContent,
} from '../utils/academicUtils';

interface CalendarViewProps {
  courses: Course[];
  schedules: ClassScheduleItem[];
  tasks: TaskItem[];
  onToggleTask: (taskId: string) => void;
  onAddTaskOnDate: (dateStr: string) => void;
  onImportTasksFromICS: (events: { summary: string; startIso: string; description?: string }[]) => void;
  onNotify: (title: string, detail?: string) => void;
}

const WEEKDAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  courses,
  schedules,
  tasks,
  onToggleTask,
  onAddTaskOnDate,
  onImportTasksFromICS,
  onNotify,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayStr = toLocalDateString(today);

  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [selectedDateStr, setSelectedDateStr] = useState(todayStr);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: { date: Date; dateStr: string; inCurrentMonth: boolean }[] = [];

    // Previous month trailing days
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth, -i);
      cells.push({ date: d, dateStr: toLocalDateString(d), inCurrentMonth: false });
    }
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ date: d, dateStr: toLocalDateString(d), inCurrentMonth: true });
    }
    // Next month leading days to fill 35 or 42 cells
    const totalCells = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalCells) {
      const d = new Date(viewYear, viewMonth + 1, nextDay++);
      cells.push({ date: d, dateStr: toLocalDateString(d), inCurrentMonth: false });
    }
    return cells;
  }, [viewMonth, viewYear]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskItem[]>();
    for (const task of tasks) {
      const dStr = task.dueDate.slice(0, 10);
      const list = map.get(dStr) ?? [];
      list.push(task);
      map.set(dStr, list);
    }
    return map;
  }, [tasks]);

  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [selectedDateStr]);

  const selectedAcademicDay = jsDayToAcademicDay(selectedDateObj.getDay());
  const selectedDayClasses = useMemo(() => {
    if (!selectedAcademicDay) return [];
    return schedules
      .filter((s) => s.dayOfWeek === selectedAcademicDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [schedules, selectedAcademicDay]);

  const selectedDayTasks = tasksByDate.get(selectedDateStr) ?? [];

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleExportICS = () => {
    const ics = generateICSContent(courses, schedules, tasks, new Date());
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jadwal-ruangkuliah.ics';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify(
      'File kalender .ics berhasil diekspor',
      'Impor file jadwal-ruangkuliah.ics ke Google Calendar, Apple Calendar, atau Outlook.'
    );
  };

  const handleImportICS = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseICSContent(text);
    if (parsed.length === 0) {
      onNotify('Tidak ada acara yang ditemukan', 'Pastikan file berformat iCalendar (.ics) yang valid.');
    } else {
      onImportTasksFromICS(parsed);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Integration Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Kalender Akademik & Sinkronisasi
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Gabungkan jadwal kuliah mingguan dan tenggat tugas dalam satu kalender, atau ekspor ke kalender eksternal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            onChange={handleImportICS}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            <span>Impor File .ics</span>
          </button>

          <button
            type="button"
            onClick={handleExportICS}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor ke Kalender (.ics)</span>
          </button>
        </div>
      </div>

      {/* Calendar Grid + Selected Day Agenda */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between pb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewMonth(today.getMonth());
                  setViewYear(today.getFullYear());
                  setSelectedDateStr(todayStr);
                }}
                className="min-h-[36px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Hari Ini
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Bulan sebelumnya"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Bulan berikutnya"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-t border-l border-slate-200 dark:border-slate-800">
            {WEEKDAY_HEADERS.map((h) => (
              <div
                key={h}
                className="border-r border-b border-slate-200 bg-slate-50 py-2 text-center text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400"
              >
                {h}
              </div>
            ))}

            {calendarDays.map((cell) => {
              const dayTasks = tasksByDate.get(cell.dateStr) ?? [];
              const academicDay = jsDayToAcademicDay(cell.date.getDay());
              const dayClassCount = academicDay
                ? schedules.filter((s) => s.dayOfWeek === academicDay).length
                : 0;
              const isSelected = selectedDateStr === cell.dateStr;
              const isToday = cell.dateStr === todayStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(cell.dateStr)}
                  className={`flex min-h-[86px] flex-col items-start justify-between border-r border-b border-slate-200 p-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                      : cell.inCurrentMonth
                      ? 'bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50'
                      : 'bg-slate-50/60 text-slate-400 dark:bg-slate-950/40 dark:text-slate-600'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isToday
                          ? 'font-bold text-indigo-600 dark:text-indigo-400'
                          : cell.inCurrentMonth
                          ? 'font-medium text-slate-800 dark:text-slate-200'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {dayClassCount > 0 && cell.inCurrentMonth && (
                      <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                        {dayClassCount} MK
                      </span>
                    )}
                  </div>

                  <div className="mt-1 w-full space-y-1">
                    {dayTasks.slice(0, 2).map((task) => (
                      <div
                        key={task.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          task.completed
                            ? 'bg-emerald-50 text-emerald-700 line-through dark:bg-emerald-950/50 dark:text-emerald-300'
                            : task.priority === 'tinggi'
                            ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                            : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        }`}
                      >
                        {task.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        +{dayTasks.length - 2} tugas lagi
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Agenda Panel */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Agenda Tanggal</p>
              <h3 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-white">
                {selectedDateObj.getDate()} {MONTH_NAMES[selectedDateObj.getMonth()]} {selectedDateObj.getFullYear()}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onAddTaskOnDate(selectedDateStr)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah Tugas</span>
            </button>
          </div>

          <div className="mt-4 space-y-5">
            <div>
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Jadwal Kuliah ({selectedDayClasses.length})
              </h4>
              {selectedDayClasses.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
                  Tidak ada sesi perkuliahan terjadwal.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedDayClasses.map((cls) => {
                    const course = courseMap.get(cls.courseId);
                    const [sh, sm] = cls.startTime.split(':').map(Number);
                    const [eh, em] = cls.endTime.split(':').map(Number);
                    const startDt = new Date(selectedDateObj);
                    startDt.setHours(sh, sm, 0, 0);
                    const endDt = new Date(selectedDateObj);
                    endDt.setHours(eh, em, 0, 0);
                    const gcalUrl = buildGoogleCalendarUrl(
                      `[${cls.type}] ${course?.name ?? 'Kuliah'}`,
                      startDt,
                      endDt,
                      `Dosen: ${course?.lecturer ?? '-'}`,
                      cls.room
                    );

                    return (
                      <li key={cls.id} className="flex items-start justify-between gap-2 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                            {course?.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                            {cls.startTime}–{cls.endTime} · {cls.room}
                          </p>
                        </div>
                        <a
                          href={gcalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Tambahkan kelas ke Google Calendar"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                        >
                          <CalendarPlus className="h-4 w-4" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tenggat Tugas ({selectedDayTasks.length})
              </h4>
              {selectedDayTasks.length === 0 ? (
                <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
                  <CalendarIcon className="h-4 w-4" />
                  <span>Tidak ada tenggat tugas pada tanggal ini.</span>
                </div>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedDayTasks.map((task) => {
                    const course = courseMap.get(task.courseId);
                    const dueObj = new Date(task.dueDate);
                    const startObj = new Date(dueObj.getTime() - task.estimatedMinutes * 60000);
                    const gcalUrl = buildGoogleCalendarUrl(
                      `[${task.category}] ${task.title}`,
                      startObj,
                      dueObj,
                      `Mata Kuliah: ${course?.name ?? '-'}`
                    );

                    return (
                      <li key={task.id} className="flex items-start justify-between gap-2 py-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => onToggleTask(task.id)}
                            aria-label={`Tandai selesai ${task.title}`}
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              task.completed
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {task.completed && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-xs font-semibold ${
                                task.completed
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {task.title}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                              {task.dueDate.slice(11, 16)} · {course?.code} · +{task.points} pts
                            </p>
                          </div>
                        </div>

                        <a
                          href={gcalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Tambahkan tugas ke Google Calendar"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                        >
                          <CalendarPlus className="h-4 w-4" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
