import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ClassScheduleItem, Course, DayOfWeek } from '../types/academic';
import { DAY_NAMES } from '../utils/academicUtils';

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  onSaveSchedule: (
    scheduleData: Omit<ClassScheduleItem, 'id'>,
    newCourse?: Omit<Course, 'id'>
  ) => void;
}

const COURSE_COLORS = ['#4F46E5', '#0284C7', '#0D9488', '#D97706', '#7C3AED', '#DC2626'];

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  courses,
  onSaveSchedule,
}) => {
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [courseId, setCourseId] = useState('');
  const [newCourseCode, setNewCourseCode] = useState('');
  const [newCourseName, setNewCourseName] = useState('');
  const [newLecturer, setNewLecturer] = useState('');
  const [newSks, setNewSks] = useState(3);
  const [newColor, setNewColor] = useState(COURSE_COLORS[0]);

  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>(1);
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [room, setRoom] = useState('');
  const [type, setType] = useState<'Kuliah' | 'Praktikum' | 'Asistensi'>('Kuliah');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setMode(courses.length > 0 ? 'existing' : 'new');
    setCourseId(courses[0]?.id ?? '');
    setNewCourseCode('');
    setNewCourseName('');
    setNewLecturer('');
    setNewSks(3);
    setNewColor(COURSE_COLORS[courses.length % COURSE_COLORS.length]);
    setDayOfWeek(1);
    setStartTime('08:00');
    setEndTime('10:00');
    setRoom('');
    setType('Kuliah');
    setError('');
  }, [isOpen, courses]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room.trim()) {
      setError('Ruang kelas atau laboratorium wajib diisi.');
      return;
    }
    if (startTime >= endTime) {
      setError('Jam selesai harus lebih lambat daripada jam mulai.');
      return;
    }
    if (mode === 'new') {
      if (!newCourseCode.trim() || !newCourseName.trim()) {
        setError('Kode dan nama mata kuliah baru wajib diisi.');
        return;
      }
      onSaveSchedule(
        {
          courseId: '',
          dayOfWeek,
          startTime,
          endTime,
          room: room.trim(),
          type,
        },
        {
          code: newCourseCode.trim().toUpperCase(),
          name: newCourseName.trim(),
          lecturer: newLecturer.trim() || 'Dosen Pengampu',
          sks: Math.max(1, Math.min(6, Number(newSks) || 3)),
          color: newColor,
        }
      );
    } else {
      if (!courseId) {
        setError('Pilih mata kuliah terlebih dahulu.');
        return;
      }
      onSaveSchedule({
        courseId,
        dayOfWeek,
        startTime,
        endTime,
        room: room.trim(),
        type,
      });
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <h2 id="schedule-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
            Tambah Jadwal Kuliah
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog jadwal"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('existing')}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'existing'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Mata Kuliah Terdaftar
            </button>
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'new'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Mata Kuliah Baru
            </button>
          </div>

          {mode === 'existing' ? (
            <div>
              <label htmlFor="sch-course" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Pilih Mata Kuliah
              </label>
              <select
                id="sch-course"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.name} ({c.sks} SKS)
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="new-code" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Kode MK
                  </label>
                  <input
                    id="new-code"
                    type="text"
                    value={newCourseCode}
                    onChange={(e) => setNewCourseCode(e.target.value)}
                    placeholder="IF320"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="col-span-2">
                  <label htmlFor="new-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nama Mata Kuliah
                  </label>
                  <input
                    id="new-name"
                    type="text"
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                    placeholder="Jaringan Komputer"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label htmlFor="new-lecturer" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Dosen Pengampu
                  </label>
                  <input
                    id="new-lecturer"
                    type="text"
                    value={newLecturer}
                    onChange={(e) => setNewLecturer(e.target.value)}
                    placeholder="Dr. Ahmad Fauzi"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="new-sks" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    SKS
                  </label>
                  <input
                    id="new-sks"
                    type="number"
                    min={1}
                    max={6}
                    value={newSks}
                    onChange={(e) => setNewSks(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Warna Penanda
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  {COURSE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewColor(c)}
                      aria-label={`Pilih warna ${c}`}
                      className={`h-7 w-7 rounded-md transition-transform ${
                        newColor === c ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="sch-day" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hari
              </label>
              <select
                id="sch-day"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value) as DayOfWeek)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {([1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((d) => (
                  <option key={d} value={d}>
                    {DAY_NAMES[d]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sch-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jenis Pertemuan
              </label>
              <select
                id="sch-type"
                value={type}
                onChange={(e) => setType(e.target.value as 'Kuliah' | 'Praktikum' | 'Asistensi')}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="Kuliah">Kuliah</option>
                <option value="Praktikum">Praktikum</option>
                <option value="Asistensi">Asistensi</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="sch-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jam Mulai
              </label>
              <input
                id="sch-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="sch-end" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Jam Selesai
              </label>
              <input
                id="sch-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sch-room" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Ruang / Gedung
            </label>
            <input
              id="sch-room"
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Contoh: Gedung C R.302 atau Lab Komputasi 1"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 whitespace-nowrap dark:bg-indigo-500 dark:hover:bg-indigo-600"
            >
              Simpan Jadwal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
