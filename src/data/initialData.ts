import {
  ClassScheduleItem,
  Course,
  FocusSession,
  PointHistoryItem,
  StudentProfile,
  TaskItem,
} from '../types/academic';

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toLocalDateTimeInput(date: Date): string {
  return `${toLocalDateString(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function addDaysAtTime(base: Date, daysOffset: number, hour: number, minute: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return toLocalDateTimeInput(d);
}

function isoHoursAgo(base: Date, hoursAgo: number): string {
  const d = new Date(base.getTime() - hoursAgo * 3600 * 1000);
  return d.toISOString();
}

export function getInitialStudentProfile(now: Date = new Date()): StudentProfile {
  return {
    name: 'Nadia Kusuma',
    major: 'Teknik Informatika',
    semester: 5,
    dailyTaskGoal: 3,
    streakDays: 6,
    lastCheckInDate: toLocalDateString(now),
    browserNotificationsEnabled: false,
    defaultReminderMinutes: 60,
  };
}

export const INITIAL_COURSES: Course[] = [
  {
    id: 'crs-asd',
    code: 'IF301',
    name: 'Algoritma & Struktur Data',
    lecturer: 'Dr. Hendra Wijaya',
    sks: 4,
    color: '#4F46E5',
  },
  {
    id: 'crs-bd',
    code: 'IF304',
    name: 'Basis Data Lanjut',
    lecturer: 'Ir. Ratna Sari, M.Kom.',
    sks: 3,
    color: '#0284C7',
  },
  {
    id: 'crs-rpl',
    code: 'IF307',
    name: 'Rekayasa Perangkat Lunak',
    lecturer: 'Budi Santoso, M.T.',
    sks: 3,
    color: '#0D9488',
  },
  {
    id: 'crs-ai',
    code: 'IF312',
    name: 'Kecerdasan Buatan',
    lecturer: 'Dr. Maya Putri',
    sks: 3,
    color: '#D97706',
  },
  {
    id: 'crs-stat',
    code: 'MA205',
    name: 'Statistika & Probabilitas',
    lecturer: 'Prof. Darmawan',
    sks: 2,
    color: '#7C3AED',
  },
];

export const INITIAL_SCHEDULES: ClassScheduleItem[] = [
  {
    id: 'sch-1',
    courseId: 'crs-asd',
    dayOfWeek: 1,
    startTime: '08:00',
    endTime: '10:30',
    room: 'Lab Komputasi 2',
    type: 'Kuliah',
  },
  {
    id: 'sch-2',
    courseId: 'crs-bd',
    dayOfWeek: 1,
    startTime: '13:00',
    endTime: '15:00',
    room: 'Gedung C R.304',
    type: 'Kuliah',
  },
  {
    id: 'sch-3',
    courseId: 'crs-rpl',
    dayOfWeek: 2,
    startTime: '09:30',
    endTime: '12:00',
    room: 'Gedung B R.201',
    type: 'Kuliah',
  },
  {
    id: 'sch-4',
    courseId: 'crs-ai',
    dayOfWeek: 3,
    startTime: '10:00',
    endTime: '12:30',
    room: 'Lab Riset AI',
    type: 'Kuliah',
  },
  {
    id: 'sch-5',
    courseId: 'crs-stat',
    dayOfWeek: 4,
    startTime: '08:00',
    endTime: '09:40',
    room: 'Gedung A R.105',
    type: 'Kuliah',
  },
  {
    id: 'sch-6',
    courseId: 'crs-asd',
    dayOfWeek: 4,
    startTime: '13:30',
    endTime: '15:30',
    room: 'Lab Komputasi 1',
    type: 'Praktikum',
  },
  {
    id: 'sch-7',
    courseId: 'crs-bd',
    dayOfWeek: 5,
    startTime: '09:00',
    endTime: '11:00',
    room: 'Lab Basis Data',
    type: 'Praktikum',
  },
  {
    id: 'sch-8',
    courseId: 'crs-rpl',
    dayOfWeek: 6,
    startTime: '09:00',
    endTime: '11:00',
    room: 'Studio Proyek TI',
    type: 'Asistensi',
  },
];

export function getInitialTasks(now: Date = new Date()): TaskItem[] {
  return [
    {
      id: 'tsk-1',
      title: 'Implementasi Graph Dijkstra & BFS di C++',
      courseId: 'crs-asd',
      category: 'Praktikum',
      priority: 'tinggi',
      dueDate: addDaysAtTime(now, 0, 21, 0),
      estimatedMinutes: 90,
      points: 80,
      completed: false,
      notes: 'Pastikan kompleksitas O((V+E) log V) dan sertakan uji 5 kasus graf berarah.',
      subtasks: [
        { id: 'st-1a', title: 'Buat adjacency list & priority queue', completed: true },
        { id: 'st-1b', title: 'Tulis unit test kasus edge-case', completed: false },
        { id: 'st-1c', title: 'Unggah laporan PDF ke portal kuliah', completed: false },
      ],
      reminderMinutesBefore: 120,
    },
    {
      id: 'tsk-2',
      title: 'Normalisasi Skema ERD & Indexing PostgreSQL',
      courseId: 'crs-bd',
      category: 'Tugas',
      priority: 'tinggi',
      dueDate: addDaysAtTime(now, 1, 17, 0),
      estimatedMinutes: 60,
      points: 70,
      completed: false,
      notes: 'Gunakan B-Tree index untuk kolom pencarian NIM dan tanggal transaksi.',
      subtasks: [
        { id: 'st-2a', title: 'Revisi relasi 3NF pada tabel KRS', completed: true },
        { id: 'st-2b', title: 'Benchmark query EXPLAIN ANALYZE', completed: false },
      ],
      reminderMinutesBefore: 180,
    },
    {
      id: 'tsk-3',
      title: 'Susun Dokumen SRS Sprint 2 Modul Autentikasi',
      courseId: 'crs-rpl',
      category: 'Proyek',
      priority: 'sedang',
      dueDate: addDaysAtTime(now, 2, 23, 59),
      estimatedMinutes: 75,
      points: 65,
      completed: false,
      notes: 'Review bersama tim sebelum asistensi hari Sabtu.',
      subtasks: [
        { id: 'st-3a', title: 'Diagram use-case & sequence', completed: true },
        { id: 'st-3b', title: 'Matriks kebutuhan fungsional', completed: false },
      ],
      reminderMinutesBefore: 60,
    },
    {
      id: 'tsk-4',
      title: 'Latihan Soal Distribusi Normal & Uji Hipotesis',
      courseId: 'crs-stat',
      category: 'Kuis',
      priority: 'sedang',
      dueDate: addDaysAtTime(now, 3, 12, 0),
      estimatedMinutes: 45,
      points: 50,
      completed: false,
      subtasks: [],
      reminderMinutesBefore: 60,
    },
    {
      id: 'tsk-5',
      title: 'Rangkum Algoritma A* Search & Heuristik',
      courseId: 'crs-ai',
      category: 'Tugas',
      priority: 'rendah',
      dueDate: addDaysAtTime(now, 5, 19, 0),
      estimatedMinutes: 40,
      points: 40,
      completed: false,
      subtasks: [],
      reminderMinutesBefore: 60,
    },
    {
      id: 'tsk-6',
      title: 'Analisis Kompleksitas Merge Sort vs Quick Sort',
      courseId: 'crs-asd',
      category: 'Tugas',
      priority: 'sedang',
      dueDate: addDaysAtTime(now, -1, 20, 0),
      estimatedMinutes: 50,
      points: 60,
      completed: true,
      completedAt: isoHoursAgo(now, 18),
      subtasks: [
        { id: 'st-6a', title: 'Plot grafik waktu eksekusi n=10^5', completed: true },
      ],
      reminderMinutesBefore: 60,
    },
    {
      id: 'tsk-7',
      title: 'Kuis Pra-Praktikum SQL Join & Subquery',
      courseId: 'crs-bd',
      category: 'Kuis',
      priority: 'rendah',
      dueDate: addDaysAtTime(now, -2, 16, 0),
      estimatedMinutes: 30,
      points: 45,
      completed: true,
      completedAt: isoHoursAgo(now, 42),
      subtasks: [],
      reminderMinutesBefore: 30,
    },
    {
      id: 'tsk-8',
      title: 'Presentasi Wireframe Low-Fidelity Aplikasi Kampus',
      courseId: 'crs-rpl',
      category: 'Proyek',
      priority: 'tinggi',
      dueDate: addDaysAtTime(now, -3, 14, 0),
      estimatedMinutes: 60,
      points: 85,
      completed: true,
      completedAt: isoHoursAgo(now, 68),
      subtasks: [],
      reminderMinutesBefore: 60,
    },
    {
      id: 'tsk-9',
      title: 'Eksperimen Mini Hill Climbing Python',
      courseId: 'crs-ai',
      category: 'Praktikum',
      priority: 'sedang',
      dueDate: addDaysAtTime(now, -4, 21, 0),
      estimatedMinutes: 55,
      points: 60,
      completed: true,
      completedAt: isoHoursAgo(now, 96),
      subtasks: [],
      reminderMinutesBefore: 60,
    },
  ];
}

export function getInitialFocusSessions(now: Date = new Date()): FocusSession[] {
  return [
    {
      id: 'foc-1',
      taskId: 'tsk-1',
      taskTitle: 'Implementasi Graph Dijkstra & BFS di C++',
      durationMinutes: 25,
      pointsEarned: 15,
      completedAt: isoHoursAgo(now, 3),
    },
    {
      id: 'foc-2',
      taskId: 'tsk-6',
      taskTitle: 'Analisis Kompleksitas Merge Sort vs Quick Sort',
      durationMinutes: 25,
      pointsEarned: 15,
      completedAt: isoHoursAgo(now, 20),
    },
    {
      id: 'foc-3',
      taskId: 'tsk-8',
      taskTitle: 'Presentasi Wireframe Low-Fidelity Aplikasi Kampus',
      durationMinutes: 25,
      pointsEarned: 15,
      completedAt: isoHoursAgo(now, 70),
    },
  ];
}

export function getInitialPointHistory(now: Date = new Date()): PointHistoryItem[] {
  return [
    {
      id: 'pt-1',
      label: 'Check-in Produktivitas Harian (Streak Hari ke-6)',
      points: 15,
      type: 'streak',
      timestamp: isoHoursAgo(now, 2),
    },
    {
      id: 'pt-2',
      label: 'Sesi Fokus 25 menit: Implementasi Graph Dijkstra',
      points: 15,
      type: 'focus',
      timestamp: isoHoursAgo(now, 3),
    },
    {
      id: 'pt-3',
      label: 'Tugas Selesai: Analisis Kompleksitas Merge Sort',
      points: 60,
      type: 'task',
      timestamp: isoHoursAgo(now, 18),
    },
    {
      id: 'pt-4',
      label: 'Bonus Tepat Waktu (>24 jam sebelum tenggat)',
      points: 20,
      type: 'early',
      timestamp: isoHoursAgo(now, 18),
    },
    {
      id: 'pt-5',
      label: 'Tugas Selesai: Kuis Pra-Praktikum SQL Join',
      points: 45,
      type: 'task',
      timestamp: isoHoursAgo(now, 42),
    },
    {
      id: 'pt-6',
      label: 'Tugas Selesai: Presentasi Wireframe Low-Fidelity',
      points: 85,
      type: 'task',
      timestamp: isoHoursAgo(now, 68),
    },
    {
      id: 'pt-7',
      label: 'Tugas Selesai: Eksperimen Mini Hill Climbing Python',
      points: 60,
      type: 'task',
      timestamp: isoHoursAgo(now, 96),
    },
  ];
}

export const MOTIVATION_QUOTES = [
  {
    quote: 'Satu bab yang dicicil hari ini lebih berharga daripada semalam penuh sebelum ujian.',
    author: 'Prinsip Anti-SKS',
  },
  {
    quote: 'Konsistensi 25 menit fokus setiap hari membangun pemahaman yang tak bisa dikebut.',
    author: 'Ritme Akademik',
  },
  {
    quote: 'Setiap tugas yang selesai bukan sekadar nilai, tapi bukti kamu mampu menepati janji pada diri sendiri.',
    author: 'Catatan Mahasiswa',
  },
  {
    quote: 'Jadwal yang terstruktur memberi ruang bebas rasa bersalah untuk beristirahat.',
    author: 'Keseimbangan Kuliah',
  },
];

export const LEVEL_TIERS = [
  { level: 1, title: 'Mahasiswa Baru', minPoints: 0, maxPoints: 200 },
  { level: 2, title: 'Pembelajar Aktif', minPoints: 200, maxPoints: 450 },
  { level: 3, title: 'Pengatur Waktu', minPoints: 450, maxPoints: 800 },
  { level: 4, title: 'Sarjana Produktif', minPoints: 800, maxPoints: 1300 },
  { level: 5, title: 'Cum Laude Konsisten', minPoints: 1300, maxPoints: 2000 },
];
