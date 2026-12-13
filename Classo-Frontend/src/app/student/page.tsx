'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import {
  DemoNotification,
  DemoTimetableSlot,
  GRADES_STORAGE_KEY,
  loadDemoNotifications,
  loadDemoTimetable,
} from '@/lib/demo-sync';

interface TimetableSlot {
  period: number;
  time: string;
  subject: string;
  teacher: string;
  room: string;
  accent: string;
}

const WEEKLY_TIMETABLE: Record<string, TimetableSlot[]> = {
  'Thứ 2': [
    { period: 1, time: '07:15 - 08:00', subject: 'Chào cờ & Sinh hoạt đầu tuần', teacher: 'GVCN Nguyễn Văn A', room: 'Sân trường', accent: 'border-l-amber-500' },
    { period: 2, time: '08:05 - 08:50', subject: 'Toán học (Đại số)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
    { period: 3, time: '09:05 - 09:50', subject: 'Ngữ văn', teacher: 'Cô Phạm Thu Hà', room: 'Phòng 201', accent: 'border-l-rose-500' },
    { period: 4, time: '09:55 - 10:40', subject: 'Tiếng Anh', teacher: 'Cô Lê Mai Anh', room: 'Lab Ngoại ngữ 2', accent: 'border-l-indigo-600' },
    { period: 5, time: '10:45 - 11:30', subject: 'Vật lý', teacher: 'Thầy Hoàng Minh Đức', room: 'Phòng TN Lý 1', accent: 'border-l-emerald-600' },
  ],
  'Thứ 3': [
    { period: 1, time: '07:15 - 08:00', subject: 'Toán học (Hình học)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
    { period: 2, time: '08:05 - 08:50', subject: 'Hóa học', teacher: 'Cô Đặng Thị Lan', room: 'Phòng TN Hóa', accent: 'border-l-teal-600' },
    { period: 3, time: '09:05 - 09:50', subject: 'Tin học', teacher: 'Thầy Vũ Quốc Bảo', room: 'Phòng Máy 1', accent: 'border-l-cyan-600' },
    { period: 4, time: '09:55 - 10:40', subject: 'Lịch sử', teacher: 'Cô Trần Mỹ Linh', room: 'Phòng 201', accent: 'border-l-orange-500' },
    { period: 5, time: '10:45 - 11:30', subject: 'Giáo dục thể chất', teacher: 'Thầy Đỗ Tuấn Kiệt', room: 'Nhà đa năng', accent: 'border-l-emerald-600' },
  ],
  'Thứ 4': [
    { period: 1, time: '07:15 - 08:00', subject: 'Ngữ văn', teacher: 'Cô Phạm Thu Hà', room: 'Phòng 201', accent: 'border-l-rose-500' },
    { period: 2, time: '08:05 - 08:50', subject: 'Tiếng Anh', teacher: 'Cô Lê Mai Anh', room: 'Phòng 201', accent: 'border-l-indigo-600' },
    { period: 3, time: '09:05 - 09:50', subject: 'Toán học (Đại số)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
    { period: 4, time: '09:55 - 10:40', subject: 'Sinh học', teacher: 'Cô Bùi Ngọc Ánh', room: 'Phòng TN Sinh', accent: 'border-l-lime-600' },
  ],
  'Thứ 5': [
    { period: 1, time: '07:15 - 08:00', subject: 'Vật lý', teacher: 'Thầy Hoàng Minh Đức', room: 'Phòng 201', accent: 'border-l-emerald-600' },
    { period: 2, time: '08:05 - 08:50', subject: 'Địa lý', teacher: 'Thầy Ngô Thanh Tùng', room: 'Phòng 201', accent: 'border-l-amber-600' },
    { period: 3, time: '09:05 - 09:50', subject: 'Tin học (Thực hành)', teacher: 'Thầy Vũ Quốc Bảo', room: 'Phòng Máy 1', accent: 'border-l-cyan-600' },
    { period: 4, time: '09:55 - 10:40', subject: 'Toán học (Ôn tập)', teacher: 'Thầy Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-blue-600' },
  ],
  'Thứ 6': [
    { period: 1, time: '07:15 - 08:00', subject: 'Tiếng Anh (Giao tiếp)', teacher: 'Cô Lê Mai Anh', room: 'Lab Ngoại ngữ 2', accent: 'border-l-indigo-600' },
    { period: 2, time: '08:05 - 08:50', subject: 'Hóa học', teacher: 'Cô Đặng Thị Lan', room: 'Phòng 201', accent: 'border-l-teal-600' },
    { period: 3, time: '09:05 - 09:50', subject: 'Ngữ văn', teacher: 'Cô Phạm Thu Hà', room: 'Phòng 201', accent: 'border-l-rose-500' },
    { period: 4, time: '09:55 - 10:40', subject: 'Sinh hoạt lớp 10A1', teacher: 'GVCN Nguyễn Văn A', room: 'Phòng 201', accent: 'border-l-amber-500' },
  ],
};

interface HomeworkItem {
  id: string;
  subject: string;
  title: string;
  dueDate: string;
  done: boolean;
}

const DEFAULT_HOMEWORK: HomeworkItem[] = [
  {
    id: 'hw-1',
    subject: 'Toán học',
    title: 'Hoàn thành bộ đề cương Chương III — Hệ thức lượng trong tam giác',
    dueDate: 'Thứ Năm · 10/12',
    done: false,
  },
  {
    id: 'hw-2',
    subject: 'Tiếng Anh',
    title: 'Unit 5 Writing: Viết đoạn văn 150 từ về chủ đề AI in Education',
    dueDate: 'Thứ Sáu · 11/12',
    done: false,
  },
  {
    id: 'hw-3',
    subject: 'Vật lý',
    title: 'Báo cáo thực hành đo gia tốc rơi tự do (bài 12 SGK)',
    dueDate: 'Đã hoàn thành',
    done: true,
  },
];

const UPCOMING_EXAMS = [
  { subject: 'Toán học (Cuối HK1)', date: '18/12/2026', time: '07:30 (90 phút)', room: 'Phòng thi 04 · SBD 10012' },
  { subject: 'Ngữ văn (Cuối HK1)', date: '19/12/2026', time: '07:30 (90 phút)', room: 'Phòng thi 04 · SBD 10012' },
  { subject: 'Tiếng Anh (Cuối HK1)', date: '20/12/2026', time: '07:30 (60 phút)', room: 'Phòng thi 04 · SBD 10012' },
];

const HOMEWORK_KEY = 'classo_demo_student_homework_v1';

interface StudentSubjectGrade {
  subject: string;
  oral: string;
  quiz15: string;
  midterm: string;
  finalExam: string;
  avg: number;
  rank: string;
}

const DEFAULT_GRADES: StudentSubjectGrade[] = [
  { subject: 'Toán học', oral: '9.0', quiz15: '9.5', midterm: '8.5', finalExam: '9.0', avg: 8.9, rank: 'Giỏi' },
  { subject: 'Ngữ văn', oral: '8.5', quiz15: '8.0', midterm: '8.5', finalExam: '8.5', avg: 8.4, rank: 'Giỏi' },
  { subject: 'Tiếng Anh', oral: '9.5', quiz15: '9.0', midterm: '9.0', finalExam: '9.5', avg: 9.3, rank: 'Giỏi' },
  { subject: 'Vật lý', oral: '8.0', quiz15: '8.5', midterm: '8.0', finalExam: '8.5', avg: 8.3, rank: 'Giỏi' },
  { subject: 'Tin học', oral: '9.5', quiz15: '10', midterm: '9.5', finalExam: '9.5', avg: 9.6, rank: 'Giỏi' },
];

export default function StudentPortalPage() {
  const [selectedDay, setSelectedDay] = useState<string>('Thứ 2');
  const [timetable, setTimetable] = useState<Record<string, DemoTimetableSlot[]>>(WEEKLY_TIMETABLE as any);
  const [homework, setHomework] = useState<HomeworkItem[]>(DEFAULT_HOMEWORK);
  const [grades, setGrades] = useState<StudentSubjectGrade[]>(DEFAULT_GRADES);
  const [notifications, setNotifications] = useState<DemoNotification[]>([]);
  const [activeTab, setActiveTab] = useState<'TIMETABLE' | 'GRADES' | 'HOMEWORK'>('TIMETABLE');

  useEffect(() => {
    const refreshNotifs = () => setNotifications(loadDemoNotifications());
    const refreshTkb = () => setTimetable(loadDemoTimetable('10A1'));
    refreshNotifs();
    refreshTkb();
    window.addEventListener('classo:notifications-updated', refreshNotifs);
    window.addEventListener('classo:timetable-updated', refreshTkb);

    if (typeof window !== 'undefined') {
      try {
        const rawHw = window.localStorage.getItem(HOMEWORK_KEY);
        if (rawHw) {
          const parsedHw = JSON.parse(rawHw);
          if (Array.isArray(parsedHw)) setHomework(parsedHw);
        }
      } catch {
        // ignore
      }

      try {
        const rawGrades = window.localStorage.getItem(GRADES_STORAGE_KEY);
        if (rawGrades) {
          const parsed = JSON.parse(rawGrades);
          const myRow = parsed.rows?.find((r: any) => r.studentCode === 'HS2026-001');
          if (myRow && typeof myRow.avg === 'number') {
            setGrades((prev) =>
              prev.map((g) =>
                g.subject === 'Toán học'
                  ? {
                      ...g,
                      oral: myRow.scores?.ORAL ?? g.oral,
                      quiz15: myRow.scores?.QUIZ_15M ?? g.quiz15,
                      midterm: myRow.scores?.MIDTERM ?? g.midterm,
                      finalExam: myRow.scores?.FINAL ?? g.finalExam,
                      avg: Number(myRow.avg.toFixed(1)),
                      rank: myRow.rank || g.rank,
                    }
                  : g,
              ),
            );
          }
        }
      } catch {
        // ignore
      }
    }

    return () => {
      window.removeEventListener('classo:notifications-updated', refreshNotifs);
      window.removeEventListener('classo:timetable-updated', refreshTkb);
    };
  }, []);

  const toggleHomework = (id: string) => {
    setHomework((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(HOMEWORK_KEY, JSON.stringify(next));
      }
      return next;
    });
  };

  const overallGpa = useMemo(() => {
    const sum = grades.reduce((acc, g) => acc + g.avg, 0);
    return (sum / grades.length).toFixed(1);
  }, [grades]);

  const pendingHwCount = homework.filter((h) => !h.done).length;
  const slots = timetable[selectedDay] ?? [];

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Top Indigo/Navy Student Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white pt-6 pb-9 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center shadow-sm">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-bold tracking-wider text-indigo-300 uppercase">
                CLASSO HỌC SINH
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/chat"
                className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition"
              >
                Chat Lớp 10A1
              </Link>
              <Link
                href="/feed"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
              >
                Bảng tin trường
              </Link>
              <Link
                href="/parent"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-amber-300 transition"
              >
                Phụ Huynh
              </Link>
              <Link
                href="/teacher/attendance"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-emerald-300 transition"
              >
                Giáo Viên
              </Link>
              <Link
                href="/admin/classes"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-blue-300 transition"
              >
                BGH / Admin
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200 mb-2">
                <Sparkles className="w-3 h-3" />
                Niên khóa 2026–2027 · Học kỳ I
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold">Chào Trần Văn C!</h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Mã HS: <strong className="text-white">HS2026-001</strong> · Lớp{' '}
                <strong className="text-white">10A1</strong> · Trường THPT Chu Văn An
              </p>
            </div>

            {/* KPI Mini Strip */}
            <div className="grid grid-cols-3 gap-2.5 sm:w-auto">
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-xs">
                <div className="text-[10px] uppercase tracking-wider text-indigo-200 font-semibold">
                  ĐTB Kỳ I
                </div>
                <div className="text-xl font-extrabold text-white mt-0.5">{overallGpa}</div>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-xs">
                <div className="text-[10px] uppercase tracking-wider text-emerald-200 font-semibold">
                  Chuyên cần
                </div>
                <div className="text-xl font-extrabold text-emerald-300 mt-0.5">98.5%</div>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-xs">
                <div className="text-[10px] uppercase tracking-wider text-amber-200 font-semibold">
                  Bài tập
                </div>
                <div className="text-xl font-extrabold text-amber-300 mt-0.5">
                  {pendingHwCount} chưa xong
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-5 space-y-6">
        {/* Primary Navigation Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-1.5 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('TIMETABLE')}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'TIMETABLE'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Thời khóa biểu</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('GRADES')}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'GRADES'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Bảng điểm cá nhân</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('HOMEWORK')}
            className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'HOMEWORK'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Bài tập &amp; Lịch thi</span>
          </button>
        </div>

        {/* TAB 1: TIMETABLE */}
        {activeTab === 'TIMETABLE' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Thời khóa biểu lớp 10A1</h2>
                <p className="text-xs text-slate-500">Áp dụng tuần 14 · Buổi sáng</p>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {Object.keys(WEEKLY_TIMETABLE).map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                      selectedDay === day
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-2.5">
              {slots.map((slot) => (
                <div
                  key={slot.period}
                  className={`p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 border-l-4 ${slot.accent} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[10px] font-bold text-slate-400">TIẾT</span>
                      <span className="text-sm font-extrabold text-slate-900 leading-none">
                        {slot.period}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{slot.subject}</div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {slot.time}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {slot.teacher}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 w-fit">
                    <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                    {slot.room}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: PERSONAL GRADES */}
        {activeTab === 'GRADES' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Bảng điểm cá nhân — Học kỳ I</h2>
                <p className="text-xs text-slate-500">
                  Đồng bộ trực tiếp từ Sổ điểm Giáo viên · Bảo mật riêng tư (chỉ mình bạn xem được).
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                Học lực: Giỏi ({overallGpa})
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 px-4 text-left">Môn học</th>
                    <th className="py-3 px-3 text-center">Miệng</th>
                    <th className="py-3 px-3 text-center">15 phút</th>
                    <th className="py-3 px-3 text-center">Giữa kỳ</th>
                    <th className="py-3 px-3 text-center">Cuối kỳ</th>
                    <th className="py-3 px-3 text-center">ĐTB</th>
                    <th className="py-3 px-4 text-center">Xếp loại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {grades.map((g) => (
                    <tr key={g.subject} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-slate-900">{g.subject}</td>
                      <td className="py-3 px-3 text-center text-slate-700">{g.oral}</td>
                      <td className="py-3 px-3 text-center text-slate-700">{g.quiz15}</td>
                      <td className="py-3 px-3 text-center text-slate-700">{g.midterm}</td>
                      <td className="py-3 px-3 text-center text-slate-700">{g.finalExam}</td>
                      <td className="py-3 px-3 text-center font-extrabold text-indigo-700">
                        {g.avg.toFixed(1)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                          {g.rank}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: HOMEWORK & EXAMS */}
        {activeTab === 'HOMEWORK' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Bài tập về nhà</h2>
                <span className="text-xs font-semibold text-amber-600">
                  {pendingHwCount} việc cần làm
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {homework.map((hw) => (
                  <button
                    key={hw.id}
                    type="button"
                    onClick={() => toggleHomework(hw.id)}
                    className="w-full p-4 text-left hover:bg-slate-50 transition flex items-start gap-3"
                  >
                    {hw.done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-[11px] font-bold text-indigo-600 uppercase">
                        {hw.subject} · {hw.dueDate}
                      </div>
                      <div
                        className={`text-sm font-semibold mt-0.5 ${
                          hw.done ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {hw.title}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="text-base font-bold text-slate-900">Lịch thi &amp; Phòng thi HK1</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {UPCOMING_EXAMS.map((exam) => (
                  <div key={exam.subject} className="p-4 space-y-1">
                    <div className="text-sm font-bold text-slate-900">{exam.subject}</div>
                    <div className="text-xs text-slate-600 flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      <span>
                        {exam.date} · {exam.time}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-emerald-700 flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{exam.room}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* School & Club Notifications */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="w-4 h-4 text-indigo-600" />
              <span>Thông báo Trường, Lớp &amp; Câu lạc bộ</span>
            </div>
            <span className="text-xs text-slate-400">{notifications.length} thông báo</span>
          </div>
          <div className="space-y-2.5">
            {notifications.slice(0, 3).map((n) => (
              <div
                key={n.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-indigo-600">{n.senderName}</span>
                  <span className="text-slate-400">{n.createdAt}</span>
                </div>
                <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                <div className="text-xs text-slate-600 line-clamp-2">{n.content}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
