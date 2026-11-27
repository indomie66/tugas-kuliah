import { LEVEL_TIERS } from '../data/initialData';
import {
  ClassScheduleItem,
  Course,
  DayOfWeek,
  FocusSession,
  SmartReminder,
  TaskCategory,
  TaskItem,
  TaskPriority,
} from '../types/academic';

export const DAY_NAMES: Record<DayOfWeek, string> = {
  1: 'Senin',
  2: 'Selasa',
  3: 'Rabu',
  4: 'Kamis',
  5: 'Jumat',
  6: 'Sabtu',
};

export const SHORT_DAY_NAMES = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTanggalSingkat(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function formatTanggalPenuh(date: Date): string {
  const dayLabel = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][date.getDay()];
  return `${dayLabel}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatWaktuRelatif(dueIso: string, now: Date = new Date()): {
  label: string;
  status: 'overdue' | 'urgent' | 'soon' | 'normal';
} {
  const due = new Date(dueIso);
  const diffMs = due.getTime() - now.getTime();
  const diffMins = Math.round(diffMs / 60000);
  const diffHours = Math.round(diffMs / 3600000);
  const diffDays = Math.round(diffMs / 86400000);

  if (diffMs < 0) {
    const absHours = Math.abs(diffHours);
    if (absHours < 24) {
      return { label: `Terlewat ${Math.max(1, absHours)} jam`, status: 'overdue' };
    }
    return { label: `Terlewat ${Math.abs(diffDays)} hari`, status: 'overdue' };
  }

  if (diffMins < 60) {
    return { label: `${Math.max(1, diffMins)} menit lagi`, status: 'urgent' };
  }
  if (diffHours < 24) {
    return { label: `${diffHours} jam lagi`, status: 'urgent' };
  }
  if (diffDays <= 2) {
    return { label: `${diffDays} hari lagi`, status: 'soon' };
  }
  return { label: `${diffDays} hari lagi`, status: 'normal' };
}

export function getSuggestedPoints(priority: TaskPriority, category: TaskCategory): number {
  const baseByPriority: Record<TaskPriority, number> = {
    rendah: 35,
    sedang: 55,
    tinggi: 80,
  };
  const bonusByCategory: Record<TaskCategory, number> = {
    Tugas: 0,
    Kuis: 5,
    Praktikum: 10,
    Proyek: 20,
    Ujian: 25,
  };
  return baseByPriority[priority] + bonusByCategory[category];
}

export function getLevelInfo(totalPoints: number) {
  let current = LEVEL_TIERS[0];
  for (const tier of LEVEL_TIERS) {
    if (totalPoints >= tier.minPoints) {
      current = tier;
    }
  }
  const nextTier = LEVEL_TIERS.find((t) => t.level === current.level + 1);
  const range = nextTier ? nextTier.minPoints - current.minPoints : current.maxPoints - current.minPoints;
  const progressInLevel = totalPoints - current.minPoints;
  const percent = nextTier ? Math.min(100, Math.round((progressInLevel / range) * 100)) : 100;

  return {
    ...current,
    nextTier,
    pointsToNext: nextTier ? Math.max(0, nextTier.minPoints - totalPoints) : 0,
    percent,
  };
}

export function jsDayToAcademicDay(jsDay: number): DayOfWeek | null {
  if (jsDay >= 1 && jsDay <= 6) {
    return jsDay as DayOfWeek;
  }
  return null;
}

export function computeSmartReminders(
  tasks: TaskItem[],
  schedules: ClassScheduleItem[],
  courses: Course[],
  now: Date = new Date()
): SmartReminder[] {
  const reminders: SmartReminder[] = [];
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const todayAcademic = jsDayToAcademicDay(now.getDay());
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const task of tasks) {
    if (task.completed) continue;
    if (task.snoozedUntil && new Date(task.snoozedUntil).getTime() > now.getTime()) {
      continue;
    }

    const due = new Date(task.dueDate);
    const diffHours = (due.getTime() - now.getTime()) / 3600000;
    const course = courseMap.get(task.courseId);
    const courseName = course ? course.name : 'Mata Kuliah';

    if (diffHours < 0) {
      reminders.push({
        id: `rem-over-${task.id}`,
        kind: 'overdue',
        severity: 'critical',
        title: `Tenggat Terlewat: ${task.title}`,
        message: `${courseName} sudah melewati batas waktu. Selesaikan sekarang untuk menyelamatkan ritme belajarmu.`,
        actionLabel: 'Selesaikan',
        taskId: task.id,
        courseId: task.courseId,
        dueTimestamp: due.getTime(),
      });
    } else if (diffHours <= 24) {
      reminders.push({
        id: `rem-urg-${task.id}`,
        kind: 'urgent_task',
        severity: 'critical',
        title: `Deadline Hari Ini: ${task.title}`,
        message: `${courseName} · Estimasi ${task.estimatedMinutes} menit (${formatWaktuRelatif(task.dueDate, now).label}).`,
        actionLabel: 'Mulai Fokus',
        taskId: task.id,
        courseId: task.courseId,
        dueTimestamp: due.getTime(),
      });
    } else if (diffHours <= 72 && task.priority === 'tinggi') {
      reminders.push({
        id: `rem-soon-${task.id}`,
        kind: 'upcoming_task',
        severity: 'warning',
        title: `Prioritas Tinggi: ${task.title}`,
        message: `${courseName} jatuh tempo dalam ${Math.ceil(diffHours / 24)} hari. Cicil 1 sesi fokus agar dapat bonus +20 poin tepat waktu.`,
        actionLabel: 'Mulai Fokus',
        taskId: task.id,
        courseId: task.courseId,
        dueTimestamp: due.getTime(),
      });
    }
  }

  if (todayAcademic) {
    const todayClasses = schedules
      .filter((s) => s.dayOfWeek === todayAcademic)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));

    for (const cls of todayClasses) {
      const [sh, sm] = cls.startTime.split(':').map(Number);
      const [eh, em] = cls.endTime.split(':').map(Number);
      const startMins = sh * 60 + sm;
      const endMins = eh * 60 + em;
      const diffMins = startMins - nowMinutes;
      const course = courseMap.get(cls.courseId);

      if (diffMins > 0 && diffMins <= 120) {
        reminders.push({
          id: `rem-cls-${cls.id}`,
          kind: 'upcoming_class',
          severity: 'info',
          title: `Kelas Segera Dimulai: ${course?.name ?? 'Kuliah'}`,
          message: `Pukul ${cls.startTime}–${cls.endTime} di ${cls.room} (${diffMins} menit lagi). Siapkan catatanmu.`,
          actionLabel: 'Lihat Jadwal',
          courseId: cls.courseId,
          dueTimestamp: now.getTime() + diffMins * 60000,
        });
      } else if (nowMinutes >= startMins && nowMinutes <= endMins) {
        reminders.push({
          id: `rem-cls-live-${cls.id}`,
          kind: 'upcoming_class',
          severity: 'info',
          title: `Sedang Berlangsung: ${course?.name ?? 'Kuliah'}`,
          message: `${cls.type} hingga pukul ${cls.endTime} di ${cls.room}.`,
          actionLabel: 'Lihat Jadwal',
          courseId: cls.courseId,
          dueTimestamp: now.getTime(),
        });
      }
    }
  }

  return reminders.sort((a, b) => {
    const severityOrder = { critical: 0, warning: 1, info: 2 };
    if (severityOrder[a.severity] !== severityOrder[b.severity]) {
      return severityOrder[a.severity] - severityOrder[b.severity];
    }
    return a.dueTimestamp - b.dueTimestamp;
  });
}

function formatICSDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function generateICSContent(
  courses: Course[],
  schedules: ClassScheduleItem[],
  tasks: TaskItem[],
  now: Date = new Date()
): string {
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RuangKuliah//Academic Planner//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Jadwal & Tugas RuangKuliah',
  ];

  // Export weekly classes starting from the next occurrence of each day
  for (const cls of schedules) {
    const course = courseMap.get(cls.courseId);
    const targetDay = cls.dayOfWeek;
    const currentDay = now.getDay() === 0 ? 7 : now.getDay();
    let delta = targetDay - currentDay;
    if (delta < 0) delta += 7;

    const startDate = new Date(now);
    startDate.setDate(now.getDate() + delta);
    const [sh, sm] = cls.startTime.split(':').map(Number);
    const [eh, em] = cls.endTime.split(':').map(Number);
    startDate.setHours(sh, sm, 0, 0);

    const endDate = new Date(startDate);
    endDate.setHours(eh, em, 0, 0);

    lines.push(
      'BEGIN:VEVENT',
      `UID:ruangkuliah-cls-${cls.id}@ruangkuliah.app`,
      `DTSTAMP:${formatICSDateTime(now)}`,
      `DTSTART:${formatICSDateTime(startDate)}`,
      `DTEND:${formatICSDateTime(endDate)}`,
      'RRULE:FREQ=WEEKLY;COUNT=16',
      `SUMMARY:${escapeICS(`[${cls.type}] ${course?.name ?? 'Kuliah'}`)}`,
      `LOCATION:${escapeICS(cls.room)}`,
      `DESCRIPTION:${escapeICS(`Dosen: ${course?.lecturer ?? '-'} | Kode: ${course?.code ?? '-'}`)}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeICS(`Kelas ${course?.name ?? 'Kuliah'} dimulai 30 menit lagi di ${cls.room}`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  // Export uncompleted tasks
  for (const task of tasks.filter((t) => !t.completed)) {
    const course = courseMap.get(task.courseId);
    const due = new Date(task.dueDate);
    const start = new Date(due.getTime() - task.estimatedMinutes * 60000);

    lines.push(
      'BEGIN:VEVENT',
      `UID:ruangkuliah-tsk-${task.id}@ruangkuliah.app`,
      `DTSTAMP:${formatICSDateTime(now)}`,
      `DTSTART:${formatICSDateTime(start)}`,
      `DTEND:${formatICS(due)}`,
      `SUMMARY:${escapeICS(`[${task.category}] ${task.title}`)}`,
      `DESCRIPTION:${escapeICS(`Mata Kuliah: ${course?.name ?? '-'} | Prioritas: ${task.priority} | Poin: +${task.points}`)}`,
      'BEGIN:VALARM',
      `TRIGGER:-PT${task.reminderMinutesBefore}M`,
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeICS(`Pengingat tenggat: ${task.title}`)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function formatICS(date: Date): string {
  return formatICSDateTime(date);
}

export function buildGoogleCalendarUrl(
  title: string,
  startDate: Date,
  endDate: Date,
  details: string,
  location = ''
): string {
  const fmt = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  };
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${fmt(startDate)}/${fmt(endDate)}`,
    details,
  });
  if (location) params.set('location', location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export interface ParsedICSEvent {
  summary: string;
  startIso: string;
  location?: string;
  description?: string;
}

export function parseICSContent(icsText: string): ParsedICSEvent[] {
  const events: ParsedICSEvent[] = [];
  const blocks = icsText.split('BEGIN:VEVENT').slice(1);

  for (const block of blocks) {
    const endIdx = block.indexOf('END:VEVENT');
    const content = endIdx >= 0 ? block.slice(0, endIdx) : block;
    const unfolded = content.replace(/\r?\n[ \t]/g, '');
    const lines = unfolded.split(/\r?\n/);

    let summary = '';
    let dtstart = '';
    let location = '';
    let description = '';

    for (const line of lines) {
      if (line.startsWith('SUMMARY')) {
        summary = line.split(':').slice(1).join(':').trim();
      } else if (line.startsWith('DTSTART')) {
        dtstart = line.split(':').slice(1).join(':').trim();
      } else if (line.startsWith('LOCATION')) {
        location = line.split(':').slice(1).join(':').trim();
      } else if (line.startsWith('DESCRIPTION')) {
        description = line.split(':').slice(1).join(':').trim();
      }
    }

    if (!summary || !dtstart) continue;

    // Parse YYYYMMDDTHHMMSS or YYYYMMDD
    const clean = dtstart.replace(/Z$/, '');
    let dateStr = '';
    const matchFull = clean.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})/);
    const matchDate = clean.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (matchFull) {
      dateStr = `${matchFull[1]}-${matchFull[2]}-${matchFull[3]}T${matchFull[4]}:${matchFull[5]}`;
    } else if (matchDate) {
      dateStr = `${matchDate[1]}-${matchDate[2]}-${matchDate[3]}T09:00`;
    }

    if (dateStr) {
      events.push({
        summary: summary.replace(/\\,/g, ',').replace(/\\;/g, ';'),
        startIso: dateStr,
        location: location ? location.replace(/\\,/g, ',') : undefined,
        description: description ? description.replace(/\\n/g, ' ') : undefined,
      });
    }
  }

  return events;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unlocked: boolean;
  rewardPoints: number;
}

export function computeAchievements(
  tasks: TaskItem[],
  focusSessions: FocusSession[],
  streakDays: number,
  totalPoints: number
): AchievementBadge[] {
  const completedTasks = tasks.filter((t) => t.completed);
  const earlyTasks = completedTasks.filter((t) => {
    if (!t.completedAt) return false;
    return new Date(t.dueDate).getTime() - new Date(t.completedAt).getTime() >= 24 * 3600 * 1000;
  });

  return [
    {
      id: 'ach-first',
      title: 'Langkah Awal',
      description: 'Selesaikan minimal 3 tugas kuliah hingga tuntas.',
      current: Math.min(3, completedTasks.length),
      target: 3,
      unlocked: completedTasks.length >= 3,
      rewardPoints: 30,
    },
    {
      id: 'ach-antisks',
      title: 'Pejuang Anti-SKS',
      description: 'Kumpulkan 3 tugas lebih dari 24 jam sebelum tenggat.',
      current: Math.min(3, earlyTasks.length),
      target: 3,
      unlocked: earlyTasks.length >= 3,
      rewardPoints: 50,
    },
    {
      id: 'ach-focus',
      title: 'Zona Fokus Penuh',
      description: 'Selesaikan 5 sesi belajar Pomodoro (25 menit).',
      current: Math.min(5, focusSessions.length),
      target: 5,
      unlocked: focusSessions.length >= 5,
      rewardPoints: 40,
    },
    {
      id: 'ach-streak',
      title: 'Ritme Konsisten',
      description: 'Jaga streak belajar harian selama 7 hari berturut-turut.',
      current: Math.min(7, streakDays),
      target: 7,
      unlocked: streakDays >= 7,
      rewardPoints: 75,
    },
    {
      id: 'ach-points',
      title: 'Kolektor 500 Poin',
      description: 'Kumpulkan total 500 poin produktivitas akademik.',
      current: Math.min(500, totalPoints),
      target: 500,
      unlocked: totalPoints >= 500,
      rewardPoints: 50,
    },
  ];
}
