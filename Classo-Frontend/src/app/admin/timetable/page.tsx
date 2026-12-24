'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface TimetableSlot {
  dayOfWeek: number;
  period: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectId?: string;
  teacherName: string;
  teacherId?: string;
  room: string;
}

interface ClassOption {
  id: string;
  name: string;
  gradeLevel: number;
  roomNumber: string | null;
}

interface SubjectOption {
  id: string;
  name: string;
  code: string;
}

interface TeacherOption {
  id: string;
  fullName: string;
  teacherCode: string;
  specialtySubject: string | null;
}

interface ExamItem {
  id: string;
  title: string;
  examDate: string;
  timeSlot: string;
  room: string;
  gradeLevel: number | null;
  class?: { id: string; name: string } | null;
  subject?: { id: string; name: string } | null;
}

const DAYS = [
  { dayOfWeek: 2, label: 'Thứ 2' },
  { dayOfWeek: 3, label: 'Thứ 3' },
  { dayOfWeek: 4, label: 'Thứ 4' },
  { dayOfWeek: 5, label: 'Thứ 5' },
  { dayOfWeek: 6, label: 'Thứ 6' },
];

const MORNING_PERIODS = [
  { period: 1, startTime: '07:30', endTime: '08:05', session: 'MORNING' as const },
  { period: 2, startTime: '08:15', endTime: '08:50', session: 'MORNING' as const },
  { period: 3, startTime: '09:10', endTime: '09:45', session: 'MORNING' as const },
  { period: 4, startTime: '09:55', endTime: '10:30', session: 'MORNING' as const },
];

const AFTERNOON_PERIODS = [
  { period: 5, startTime: '14:00', endTime: '14:35', session: 'AFTERNOON' as const },
  { period: 6, startTime: '14:45', endTime: '15:20', session: 'AFTERNOON' as const },
  { period: 7, startTime: '15:30', endTime: '16:05', session: 'AFTERNOON' as const },
];

const PERIOD_GROUPS = [
  {
    key: 'MORNING',
    label: 'Buổi Sáng (Tiết 1 – Tiết 4 · 07:30 – 10:30)',
    bannerClass: 'bg-blue-50/90 text-blue-900 border-y border-blue-100',
    cardAccent: 'bg-slate-50/80 hover:bg-blue-50/70 border-slate-200/80 hover:border-blue-300',
    periods: MORNING_PERIODS,
  },
  {
    key: 'AFTERNOON',
    label: 'Buổi Chiều (Tiết 5 – Tiết 7 · 14:00 – 16:05)',
    bannerClass: 'bg-amber-50/90 text-amber-900 border-y border-amber-100',
    cardAccent: 'bg-amber-50/30 hover:bg-amber-50/80 border-amber-200/70 hover:border-amber-300',
    periods: AFTERNOON_PERIODS,
  },
];

export default function AdminTimetablePage() {
  const [tab, setTab] = useState<'TIMETABLE' | 'EXAMS'>('TIMETABLE');
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editing, setEditing] = useState<{
    dayOfWeek: number;
    dayLabel: string;
    period: number;
    startTime: string;
    endTime: string;
    subjectId: string;
    subjectName: string;
    teacherId: string;
    teacherName: string;
    room: string;
    hasExisting: boolean;
  } | null>(null);

  // Exam form
  const [examTitle, setExamTitle] = useState('');
  const [examGrade, setExamGrade] = useState(5);
  const [examSubjectId, setExamSubjectId] = useState('');
  const [examDate, setExamDate] = useState('2026-12-24');
  const [examTimeSlot, setExamTimeSlot] = useState('07:30 - 09:00 (90 phút)');
  const [examRoom, setExamRoom] = useState('Phòng thi 04');

  const loadMeta = useCallback(async () => {
    setLoading(true);
    try {
      const [clsList, subList, tList, examList] = await Promise.all([
        apiJson<ClassOption[]>('/classes'),
        apiJson<SubjectOption[]>('/subjects'),
        apiJson<TeacherOption[]>('/teachers'),
        apiJson<ExamItem[]>('/learning/exams'),
      ]);
      setClasses(clsList);
      setSubjects(subList);
      setTeachers(tList);
      setExams(examList);
      if (clsList.length > 0 && !selectedClassId) {
        setSelectedClassId(clsList[0].id);
      }
      if (subList.length > 0 && !examSubjectId) {
        setExamSubjectId(subList[0].id);
      }
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [examSubjectId, selectedClassId]);

  const loadClassTimetable = useCallback(async (classId: string) => {
    if (!classId) return;
    try {
      const data = await apiJson<{ slots: TimetableSlot[] }>(`/timetable/class/${classId}`);
      setSlots(Array.isArray(data?.slots) ? data.slots : []);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  }, []);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    if (selectedClassId) {
      void loadClassTimetable(selectedClassId);
    }
  }, [selectedClassId, loadClassTimetable]);

  const selectedClass = classes.find((c) => c.id === selectedClassId);

  const getSlot = (dayOfWeek: number, period: number) =>
    slots.find((s) => s.dayOfWeek === dayOfWeek && s.period === period);

  const openEditor = (
    dayOfWeek: number,
    dayLabel: string,
    period: number,
    startTime: string,
    endTime: string,
  ) => {
    const existing = getSlot(dayOfWeek, period);
    setEditing({
      dayOfWeek,
      dayLabel,
      period,
      startTime: existing?.startTime || startTime,
      endTime: existing?.endTime || endTime,
      subjectId: existing?.subjectId || '',
      subjectName: existing?.subjectName || subjects[0]?.name || '',
      teacherId: existing?.teacherId || teachers[0]?.id || '',
      teacherName: existing?.teacherName || teachers[0]?.fullName || '',
      room: existing?.room || selectedClass?.roomNumber || 'Phòng A201',
      hasExisting: Boolean(existing),
    });
  };

  const persistSlots = async (nextSlots: TimetableSlot[], msg: string) => {
    if (!selectedClassId) return;
    setSaving(true);
    setBanner(null);
    try {
      const saved = await apiJson<{ slots: TimetableSlot[] }>(
        `/timetable/class/${selectedClassId}`,
        {
          method: 'PUT',
          body: JSON.stringify({ slots: nextSlots }),
        },
      );
      setSlots(saved.slots ?? nextSlots);
      setEditing(null);
      setBanner({ type: 'ok', text: msg });
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.subjectName.trim()) return;

    const rest = slots.filter(
      (s) => !(s.dayOfWeek === editing.dayOfWeek && s.period === editing.period),
    );
    const updated: TimetableSlot[] = [
      ...rest,
      {
        dayOfWeek: editing.dayOfWeek,
        period: editing.period,
        startTime: editing.startTime,
        endTime: editing.endTime,
        subjectName: editing.subjectName.trim(),
        subjectId: editing.subjectId || undefined,
        teacherName: editing.teacherName.trim() || 'GV Bộ môn',
        teacherId: editing.teacherId || undefined,
        room: editing.room.trim() || 'Phòng học',
      },
    ];

    await persistSlots(
      updated,
      `Đã lưu ${editing.dayLabel} · Tiết ${editing.period} của lớp ${selectedClass?.name} vào PostgreSQL!`,
    );
  };

  const handleRemoveSlot = async () => {
    if (!editing) return;
    const rest = slots.filter(
      (s) => !(s.dayOfWeek === editing.dayOfWeek && s.period === editing.period),
    );
    await persistSlots(
      rest,
      `Đã xóa tiết học ${editing.dayLabel} · Tiết ${editing.period} khỏi Thời khóa biểu lớp ${selectedClass?.name}!`,
    );
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examRoom.trim()) return;
    setBanner(null);
    try {
      await apiJson('/learning/exams', {
        method: 'POST',
        body: JSON.stringify({
          title: examTitle.trim(),
          gradeLevel: Number(examGrade),
          subjectId: examSubjectId || undefined,
          examDate,
          timeSlot: examTimeSlot.trim(),
          room: examRoom.trim(),
        }),
      });
      setExamTitle('');
      const examList = await apiJson<ExamItem[]>('/learning/exams');
      setExams(examList);
      setBanner({ type: 'ok', text: 'Đã lưu lịch thi mới vào bảng exam_schedules (PostgreSQL)!' });
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDeleteExam = async (id: string) => {
    try {
      await apiJson(`/learning/exams/${id}`, { method: 'DELETE' });
      setExams((prev) => prev.filter((x) => x.id !== id));
      setBanner({ type: 'ok', text: 'Đã xóa lịch thi khỏi CSDL!' });
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-blue-600" />
            Thời Khóa Biểu &amp; Lịch Thi Toàn Trường
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Lưu trực tiếp vào PostgreSQL và đồng bộ tức thời sang Cổng Giáo viên, Phụ huynh &amp; Học sinh.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('TIMETABLE')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                tab === 'TIMETABLE' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Thời khóa biểu tuần
            </button>
            <button
              type="button"
              onClick={() => setTab('EXAMS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                tab === 'EXAMS' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Lịch thi ({exams.length})
            </button>
          </div>

          {tab === 'TIMETABLE' && (
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 shadow-xs"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name} (Khối {c.gradeLevel})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center gap-2 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {banner.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Đang tải thời khóa biểu &amp; lịch thi từ PostgreSQL...</span>
        </div>
      ) : tab === 'TIMETABLE' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 px-4 text-left w-32">Tiết / Giờ</th>
                {DAYS.map((d) => (
                  <th key={d.dayOfWeek} className="py-3 px-3 text-left">
                    {d.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERIOD_GROUPS.map((group) => (
                <React.Fragment key={group.key}>
                  <tr className={group.bannerClass}>
                    <td colSpan={DAYS.length + 1} className="py-2 px-4 text-xs font-extrabold tracking-wide uppercase">
                      {group.label}
                    </td>
                  </tr>
                  {group.periods.map(({ period, startTime, endTime }) => (
                    <tr key={period}>
                      <td className="py-3 px-4 align-top bg-slate-50/50 border-r border-slate-100">
                        <div className="text-sm font-extrabold text-slate-900">Tiết {period}</div>
                        <div className="text-[11px] text-slate-500">
                          {startTime} - {endTime}
                        </div>
                      </td>
                      {DAYS.map(({ dayOfWeek, label }) => {
                        const slot = getSlot(dayOfWeek, period);
                        return (
                          <td
                            key={dayOfWeek}
                            className="p-2 align-top border-r border-slate-100 last:border-r-0"
                          >
                            <button
                              type="button"
                              onClick={() => openEditor(dayOfWeek, label, period, startTime, endTime)}
                              className={`w-full text-left p-2.5 rounded-xl border transition group ${
                                slot
                                  ? group.cardAccent
                                  : 'bg-white hover:bg-slate-50 border-dashed border-slate-200 text-slate-400'
                              }`}
                            >
                              {slot ? (
                                <div className="space-y-1">
                                  <div className="flex items-start justify-between gap-1">
                                    <span className="text-xs font-bold text-slate-900 leading-snug">
                                      {slot.subjectName}
                                    </span>
                                    <Edit3 className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 shrink-0" />
                                  </div>
                                  <div className="text-[11px] text-slate-600">{slot.teacherName}</div>
                                  <div className="text-[10px] font-semibold text-blue-600">
                                    {slot.room}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-[11px] py-3 text-center">+ Thêm tiết</div>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* TAB 2: Exam Schedules */
        <div className="space-y-4">
          <form
            onSubmit={handleCreateExam}
            className="bg-white p-5 rounded-2xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên bài thi / Kỳ thi *
              </label>
              <input
                required
                placeholder="VD: Toán học (Cuối HK1)"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Khối</label>
              <select
                value={examGrade}
                onChange={(e) => setExamGrade(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
              >
                <option value={1}>Khối 1</option>
                <option value={2}>Khối 2</option>
                <option value={3}>Khối 3</option>
                <option value={4}>Khối 4</option>
                <option value={5}>Khối 5</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày thi *</label>
              <input
                type="date"
                required
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giờ thi &amp; Phòng
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  required
                  placeholder="07:30 (90p)"
                  value={examTimeSlot}
                  onChange={(e) => setExamTimeSlot(e.target.value)}
                  className="px-2.5 py-2 border border-slate-200 rounded-xl text-xs"
                />
                <input
                  required
                  placeholder="Phòng 04"
                  value={examRoom}
                  onChange={(e) => setExamRoom(e.target.value)}
                  className="px-2.5 py-2 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm lịch thi
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {exams.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Chưa có lịch thi nào trong cơ sở dữ liệu.
              </div>
            ) : (
              exams.map((ex) => (
                <div key={ex.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900">
                        {ex.title}{' '}
                        {ex.gradeLevel ? (
                          <span className="ml-1.5 px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">
                            Khối {ex.gradeLevel}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-3">
                        <span>
                          Ngày: {new Date(ex.examDate).toLocaleDateString('vi-VN')} · {ex.timeSlot}
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <MapPin className="w-3.5 h-3.5" />
                          {ex.room}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteExam(ex.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Edit Timetable Slot Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSlot}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Lớp {selectedClass?.name} · {editing.dayLabel} · Tiết {editing.period}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chọn nhanh từ Danh mục Môn học
              </label>
              <select
                value={editing.subjectId}
                onChange={(e) => {
                  const sub = subjects.find((s) => s.id === e.target.value);
                  setEditing({
                    ...editing,
                    subjectId: e.target.value,
                    subjectName: sub ? sub.name : editing.subjectName,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs mb-2"
              >
                <option value="">-- Hoặc nhập tên hoạt động bên dưới (VD: Chào cờ) --</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={editing.subjectName}
                onChange={(e) => setEditing({ ...editing, subjectName: e.target.value })}
                placeholder="Tên môn học / tiết sinh hoạt..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giáo viên giảng dạy (từ CSDL)
              </label>
              <select
                value={editing.teacherId}
                onChange={(e) => {
                  const t = teachers.find((x) => x.id === e.target.value);
                  setEditing({
                    ...editing,
                    teacherId: e.target.value,
                    teacherName: t ? t.fullName : editing.teacherName,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              >
                <option value="">-- Chọn giáo viên --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.specialtySubject || t.teacherCode})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phòng học</label>
              <input
                type="text"
                value={editing.room}
                onChange={(e) => setEditing({ ...editing, room: e.target.value })}
                placeholder="VD: Phòng A201"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {editing.hasExisting ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleRemoveSlot}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa tiết
                </button>
              ) : (
                <span />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-xs font-bold text-white"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Lưu tiết học
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
