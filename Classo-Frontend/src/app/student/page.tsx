'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  Loader2,
  LogOut,
  MapPin,
  Sparkles,
  User,
} from 'lucide-react';
import {
  apiJson,
  clearStoredSession,
  computeRankFromAverage,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  SemesterInfo,
  switchSeededRoleSession,
} from '@/lib/api';
import { ClassoAiAssistant } from '@/components/rag/ClassoAiAssistant';

interface ScheduleSlot {
  dayOfWeek: number;
  period: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string;
  room: string;
  className: string;
}

interface StudentGradeSubject {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  scores: Partial<
    Record<'ORAL' | 'MINUTE_15' | 'MINUTE_45' | 'MID_TERM' | 'FINAL_TERM', number | null>
  >;
  average: number | null;
  rank: string;
  comment: string;
}

interface HomeworkItem {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  subject: { id: string; name: string } | null;
  done: boolean;
}

interface ExamItem {
  id: string;
  title: string;
  examDate: string;
  timeSlot: string;
  room: string;
}

interface AttendanceRecordItem {
  id: string;
  date: string;
  status: 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE';
}

interface InboxItem {
  id: string;
  title: string;
  content: string;
  senderName: string;
  isRead: boolean;
  createdAt: string;
}

const DAY_TABS = [
  { dayOfWeek: 2, label: 'Thứ 2' },
  { dayOfWeek: 3, label: 'Thứ 3' },
  { dayOfWeek: 4, label: 'Thứ 4' },
  { dayOfWeek: 5, label: 'Thứ 5' },
  { dayOfWeek: 6, label: 'Thứ 6' },
];

export default function StudentPortalPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [semesters, setSemesters] = useState<SemesterInfo[]>([]);
  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [selectedDay, setSelectedDay] = useState<number>(2);
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [grades, setGrades] = useState<StudentGradeSubject[]>([]);
  const [homeworks, setHomeworks] = useState<HomeworkItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecordItem[]>([]);
  const [notifications, setNotifications] = useState<InboxItem[]>([]);
  const [activeTab, setActiveTab] = useState<'TIMETABLE' | 'GRADES' | 'HOMEWORK'>('TIMETABLE');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStudentPortal = useCallback(
    async (semOverride?: string) => {
      if (!getStoredToken()) {
        router.replace('/login?next=/student');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        let me = await fetchCurrentProfile();
        if (me.currentRole !== 'STUDENT') {
          await switchSeededRoleSession('STUDENT');
          me = await fetchCurrentProfile();
        }
        setProfile(me);

        const sems = me.currentAcademicYear?.semesters ?? [];
        setSemesters(sems);
        const targetSem =
          semOverride || selectedSemId || sems.find((s) => s.isCurrent)?.id || sems[0]?.id || '';
        if (targetSem && !selectedSemId) setSelectedSemId(targetSem);

        const [tkbRes, gradesRes, hwRes, examRes, attRes, notifRes] = await Promise.all([
          apiJson<{ slots: ScheduleSlot[] }>('/timetable/my-schedule'),
          apiJson<{ subjects: StudentGradeSubject[] }>(
            `/grades/my-grades${targetSem ? `?semesterId=${targetSem}` : ''}`,
          ),
          apiJson<HomeworkItem[]>('/learning/homeworks'),
          apiJson<ExamItem[]>('/learning/exams'),
          apiJson<AttendanceRecordItem[]>('/attendance/my-records'),
          apiJson<{ items: InboxItem[] }>('/notifications/inbox?limit=10'),
        ]);

        setSlots(tkbRes?.slots ?? []);
        setGrades(gradesRes?.subjects ?? []);
        setHomeworks(hwRes ?? []);
        setExams(examRes ?? []);
        setAttendance(attRes ?? []);
        setNotifications(notifRes?.items ?? []);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [router, selectedSemId],
  );

  useEffect(() => {
    void loadStudentPortal();
  }, [loadStudentPortal]);

  const toggleHomework = async (id: string) => {
    try {
      const res = await apiJson<{ homeworkId: string; done: boolean }>(
        `/learning/homeworks/${id}/toggle`,
        { method: 'PATCH' },
      );
      setHomeworks((prev) =>
        prev.map((h) => (h.id === id ? { ...h, done: res.done } : h)),
      );
    } catch {
      // ignore
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    try {
      await apiJson(`/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  };

  const validAvgs = useMemo(
    () => grades.map((g) => g.average).filter((v): v is number => v !== null),
    [grades],
  );
  const overallGpaNum = useMemo(() => {
    if (validAvgs.length === 0) return null;
    return Math.round((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length) * 10) / 10;
  }, [validAvgs]);

  const overallRank = computeRankFromAverage(overallGpaNum);

  const attendanceRate = useMemo(() => {
    if (attendance.length === 0) return null;
    const ok = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
    return Math.round((ok / attendance.length) * 1000) / 10;
  }, [attendance]);

  const pendingHwCount = homeworks.filter((h) => !h.done).length;
  const daySlots = slots.filter((s) => s.dayOfWeek === selectedDay);

  const handleSwitchPortal = async (role: 'SCHOOL_ADMIN' | 'TEACHER' | 'PARENT') => {
    try {
      const path = await switchSeededRoleSession(role);
      router.push(path);
    } catch {
      router.push('/login');
    }
  };

  const handleLogout = () => {
    clearStoredSession();
    router.push('/login');
  };

  const stu = profile?.studentProfile;
  const currentSemName = semesters.find((s) => s.id === selectedSemId)?.name || 'Học kỳ hiện tại';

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
                Chat Lớp {stu?.currentClass?.name || ''}
              </Link>
              <Link
                href="/feed"
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition"
              >
                Bảng tin trường
              </Link>
              <button
                type="button"
                onClick={() => handleSwitchPortal('PARENT')}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-amber-300 transition"
              >
                Phụ Huynh
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPortal('TEACHER')}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-emerald-300 transition"
              >
                Giáo Viên
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPortal('SCHOOL_ADMIN')}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-blue-300 transition"
              >
                BGH / Admin
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-600 text-white transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-[11px] font-semibold text-indigo-200 mb-2">
                <Sparkles className="w-3 h-3" />
                {profile?.currentAcademicYear
                  ? `Niên khóa ${profile.currentAcademicYear.name} · ${currentSemName}`
                  : 'Đang tải niên khóa...'}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                Chào {stu?.fullName || profile?.fullName || 'Học sinh'}!
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Mã HS: <strong className="text-white">{stu?.studentCode || '—'}</strong> · Lớp{' '}
                <strong className="text-white">{stu?.currentClass?.name || '—'}</strong> ·{' '}
                {profile?.currentSchool?.name || ''}
              </p>
            </div>

            {/* KPI Mini Strip (100% from DB) */}
            <div className="grid grid-cols-3 gap-2.5 sm:w-auto">
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-xs">
                <div className="text-[10px] uppercase tracking-wider text-indigo-200 font-semibold">
                  ĐTB {currentSemName}
                </div>
                <div className="text-xl font-extrabold text-white mt-0.5">
                  {overallGpaNum !== null ? overallGpaNum.toFixed(1) : '—'}
                </div>
              </div>
              <div className="px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/10 backdrop-blur-xs">
                <div className="text-[10px] uppercase tracking-wider text-emerald-200 font-semibold">
                  Chuyên cần
                </div>
                <div className="text-xl font-extrabold text-emerald-300 mt-0.5">
                  {attendanceRate !== null ? `${attendanceRate}%` : '—'}
                </div>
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

        {loading ? (
          <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            <span>Đang đồng bộ dữ liệu học tập cá nhân từ PostgreSQL...</span>
          </div>
        ) : error ? (
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <>
            {/* TAB 1: TIMETABLE */}
            {activeTab === 'TIMETABLE' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Thời khóa biểu lớp {stu?.currentClass?.name || ''}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Đồng bộ trực tiếp từ phân hệ Xếp Thời khóa biểu BGH
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {DAY_TABS.map((d) => (
                      <button
                        key={d.dayOfWeek}
                        type="button"
                        onClick={() => setSelectedDay(d.dayOfWeek)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                          selectedDay === d.dayOfWeek
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                {daySlots.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Chưa có tiết học nào được xếp cho ngày này trong CSDL.
                  </div>
                ) : (
                  <div className="p-4 space-y-5">
                    {[
                      {
                        key: 'MORNING',
                        label: 'Buổi Sáng (Tiết 1 – Tiết 4 · 07:30 – 10:30)',
                        badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
                        borderClass: 'border-l-indigo-600',
                        items: daySlots.filter((s) => s.period <= 4),
                      },
                      {
                        key: 'AFTERNOON',
                        label: 'Buổi Chiều (Tiết 5 – Tiết 7 · 14:00 – 16:05)',
                        badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
                        borderClass: 'border-l-amber-500',
                        items: daySlots.filter((s) => s.period >= 5),
                      },
                    ].map((session) => (
                      <div key={session.key} className="space-y-2.5">
                        <div
                          className={`px-3 py-1.5 rounded-lg border text-xs font-extrabold uppercase tracking-wide ${session.badgeClass}`}
                        >
                          {session.label}
                        </div>
                        {session.items.length === 0 ? (
                          <div className="px-4 py-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400">
                            Không có tiết học trong buổi này.
                          </div>
                        ) : (
                          session.items.map((slot) => (
                            <div
                              key={`${slot.dayOfWeek}-${slot.period}`}
                              className={`p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 border-l-4 ${session.borderClass} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                            >
                              <div className="flex items-start gap-3.5">
                                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                                  <span className="text-[10px] font-bold text-slate-400">TIẾT</span>
                                  <span className="text-sm font-extrabold text-slate-900 leading-none">
                                    {slot.period}
                                  </span>
                                </div>
                                <div>
                                  <div className="text-sm font-bold text-slate-900">
                                    {slot.subjectName}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      {slot.startTime} - {slot.endTime}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <User className="w-3.5 h-3.5 text-slate-400" />
                                      {slot.teacherName}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 w-fit">
                                <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                                {slot.room}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: PERSONAL GRADES (Full 5 columns from PostgreSQL) */}
            {activeTab === 'GRADES' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Bảng điểm cá nhân — {currentSemName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Truy xuất trực tiếp từ bảng <code>grade_entries</code> · Bảo mật riêng tư (chỉ
                      học sinh xem điểm của mình).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {semesters.length > 0 && (
                      <select
                        value={selectedSemId}
                        onChange={(e) => {
                          setSelectedSemId(e.target.value);
                          void loadStudentPortal(e.target.value);
                        }}
                        className="px-3 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-slate-50"
                      >
                        {semesters.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <span
                      className={`inline-flex items-center whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold ${overallRank.badgeClass}`}
                    >
                      {overallGpaNum !== null
                        ? `${overallRank.rank} (${overallGpaNum.toFixed(1)})`
                        : 'Chưa xếp loại'}
                    </span>
                  </div>
                </div>

                {grades.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Chưa có đầu điểm nào được lưu trong học kỳ này.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-3 px-4 text-left">Môn học</th>
                          <th className="py-3 px-2 text-center">Miệng</th>
                          <th className="py-3 px-2 text-center">15p</th>
                          <th className="py-3 px-2 text-center">45p</th>
                          <th className="py-3 px-2 text-center">Giữa kỳ</th>
                          <th className="py-3 px-2 text-center">Cuối kỳ</th>
                          <th className="py-3 px-3 text-center">ĐTB</th>
                          <th className="py-3 px-4 text-center">Xếp loại</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {grades.map((g) => {
                          const rMeta = computeRankFromAverage(g.average);
                          return (
                            <tr key={g.subjectId} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900">{g.subjectName}</div>
                                {g.comment && (
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {g.comment}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-700">
                                {g.scores.ORAL ?? '—'}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-700">
                                {g.scores.MINUTE_15 ?? '—'}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-700">
                                {g.scores.MINUTE_45 ?? '—'}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-700">
                                {g.scores.MID_TERM ?? '—'}
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-700">
                                {g.scores.FINAL_TERM ?? '—'}
                              </td>
                              <td className="py-3 px-3 text-center font-extrabold text-indigo-700">
                                {g.average !== null ? g.average.toFixed(1) : '—'}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <span
                                  className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-bold ${rMeta.badgeClass}`}
                                >
                                  {rMeta.rank}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: HOMEWORK & EXAMS (From PostgreSQL homeworks & exam_schedules) */}
            {activeTab === 'HOMEWORK' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">Bài tập về nhà (CSDL)</h2>
                    <span className="text-xs font-semibold text-amber-600">
                      {pendingHwCount} việc cần làm
                    </span>
                  </div>
                  {homeworks.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Hiện chưa có bài tập về nhà nào được giao cho lớp.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {homeworks.map((hw) => (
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
                              {hw.subject?.name || 'Bài tập'}
                              {hw.dueDate
                                ? ` · Hạn ${new Date(hw.dueDate).toLocaleDateString('vi-VN')}`
                                : ''}
                            </div>
                            <div
                              className={`text-sm font-semibold mt-0.5 ${
                                hw.done ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {hw.title}
                            </div>
                            {hw.description && (
                              <div className="text-xs text-slate-500 mt-0.5">{hw.description}</div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100">
                    <h2 className="text-base font-bold text-slate-900">Lịch thi &amp; Phòng thi</h2>
                  </div>
                  {exams.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      Chưa có lịch thi được công bố trong CSDL.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {exams.map((exam) => (
                        <div key={exam.id} className="p-4 space-y-1">
                          <div className="text-sm font-bold text-slate-900">{exam.title}</div>
                          <div className="text-xs text-slate-600 flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                            <span>
                              {new Date(exam.examDate).toLocaleDateString('vi-VN')} ·{' '}
                              {exam.timeSlot}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-emerald-700 flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{exam.room}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Scoped School & Class Notifications */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Bell className="w-4 h-4 text-indigo-600" />
                  <span>Thông báo Trường &amp; Lớp của bạn</span>
                </div>
                <span className="text-xs text-slate-400">{notifications.length} thông báo</span>
              </div>
              {notifications.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Không có thông báo mới.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notifications.slice(0, 5).map((n) => (
                    <div
                      key={n.id}
                      onClick={() => !n.isRead && handleMarkNotifRead(n.id)}
                      className={`p-3.5 rounded-xl border space-y-1 cursor-pointer transition ${
                        n.isRead
                          ? 'bg-slate-50 border-slate-200/70'
                          : 'bg-indigo-50/60 border-indigo-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-indigo-600">
                          {!n.isRead ? '● MỚI · ' : ''}
                          {n.senderName}
                        </span>
                        <span className="text-slate-400">
                          {new Date(n.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900">{n.title}</div>
                      <div className="text-xs text-slate-600">{n.content}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Trợ lý AI Học tập (Hybrid RAG) */}
            <ClassoAiAssistant role="STUDENT" inlineCard />
          </>
        )}
      </div>
      <ClassoAiAssistant role="STUDENT" />
    </div>
  );
}
