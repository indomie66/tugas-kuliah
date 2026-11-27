import React, { useMemo, useState } from 'react';
import { BookOpen, MapPin, Plus, Trash2, User } from 'lucide-react';
import { ClassScheduleItem, Course, DayOfWeek, TaskItem } from '../types/academic';
import { DAY_NAMES, jsDayToAcademicDay } from '../utils/academicUtils';

interface ScheduleViewProps {
  courses: Course[];
  schedules: ClassScheduleItem[];
  tasks: TaskItem[];
  onOpenNewSchedule: () => void;
  onDeleteSchedule: (scheduleId: string) => void;
  onAddTaskForCourse: (courseId: string) => void;
}

const DAYS: DayOfWeek[] = [1, 2, 3, 4, 5, 6];

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  courses,
  schedules,
  tasks,
  onOpenNewSchedule,
  onDeleteSchedule,
  onAddTaskForCourse,
}) => {
  const todayAcademic = jsDayToAcademicDay(new Date().getDay());
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'all'>('all');

  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const totalSks = useMemo(() => courses.reduce((acc, c) => acc + c.sks, 0), [courses]);

  const displayedDays = selectedDay === 'all' ? DAYS : [selectedDay];

  return (
    <div className="space-y-6">
      {/* Header & Day Filter */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Jadwal Perkuliahan Semester Ini
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {courses.length} mata kuliah · Total {totalSks} SKS · {schedules.length} sesi pertemuan per minggu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSelectedDay('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                selectedDay === 'all'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Semua Hari
            </button>
            {DAYS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDay(d)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedDay === d
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {DAY_NAMES[d].slice(0, 3)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenNewSchedule}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Jadwal</span>
          </button>
        </div>
      </div>

      {/* Weekly Day Columns */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {displayedDays.map((day) => {
          const isToday = todayAcademic === day;
          const dayItems = schedules
            .filter((s) => s.dayOfWeek === day)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));

          return (
            <section
              key={day}
              className={`rounded-xl border bg-white dark:bg-slate-900 ${
                isToday
                  ? 'border-indigo-400 dark:border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {DAY_NAMES[day]}
                  </h3>
                  {isToday && (
                    <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      · Hari Ini
                    </span>
                  )}
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {dayItems.length} sesi
                </span>
              </div>

              {dayItems.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-slate-400 dark:text-slate-500">
                  Tidak ada jadwal kelas pada hari {DAY_NAMES[day]}.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dayItems.map((item) => {
                    const course = courseMap.get(item.courseId);
                    return (
                      <li key={item.id} className="flex items-start justify-between gap-3 px-5 py-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-xs"
                              style={{ backgroundColor: course?.color ?? '#4F46E5' }}
                            />
                            <span className="font-mono font-medium tabular-nums text-slate-600 dark:text-slate-300">
                              {item.startTime}–{item.endTime}
                            </span>
                            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                            <span className="text-slate-500 dark:text-slate-400">{item.type}</span>
                          </div>
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {course?.name ?? 'Mata Kuliah'}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {item.room}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <User className="h-3.5 w-3.5" />
                              {course?.lecturer}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteSchedule(item.id)}
                          aria-label={`Hapus jadwal ${course?.name ?? ''}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {/* Course Directory Table */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Daftar Mata Kuliah Aktif
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ringkasan SKS, dosen pengampu, dan sisa tugas per mata kuliah.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-6 py-3">Kode</th>
                <th className="px-6 py-3">Mata Kuliah</th>
                <th className="px-6 py-3">Dosen Pengampu</th>
                <th className="px-6 py-3 text-right">SKS</th>
                <th className="px-6 py-3 text-right">Tugas Aktif</th>
                <th className="px-6 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((course) => {
                const activeCount = tasks.filter((t) => t.courseId === course.id && !t.completed).length;
                return (
                  <tr
                    key={course.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-6 py-3.5 font-mono text-xs font-medium text-slate-600 whitespace-nowrap dark:text-slate-300">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-xs"
                          style={{ backgroundColor: course.color }}
                        />
                        {course.code}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white">
                      {course.name}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {course.lecturer}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {course.sks}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {activeCount}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onAddTaskForCourse(course.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline whitespace-nowrap dark:text-indigo-400"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>+ Tugas</span>
                      </button>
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
