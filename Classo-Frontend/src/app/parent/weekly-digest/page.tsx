'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  MessageSquareText,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  switchSeededRoleSession,
} from '@/lib/api';

interface WeeklyDigestData {
  weekLabel: string;
  weekStart: string;
  weekEnd: string;
  student: { id: string; fullName: string; studentCode: string; className: string } | null;
  attendance: {
    total: number;
    present: number;
    excused: number;
    unexcused: number;
    late: number;
    ratePercent: number;
    records: Array<{ date: string; status: string; statusLabel: string; reason: string | null }>;
  };
  grades: Array<{
    id: string;
    subjectName: string;
    assessmentLabel: string;
    score: number | null;
    comment: string | null;
    teacherName: string;
    updatedAt: string;
  }>;
  homeworks: {
    total: number;
    completed: number;
    pending: number;
    items: Array<{
      id: string;
      title: string;
      subjectName: string;
      dueDate: string | null;
      completed: boolean;
    }>;
  };
  upcomingExams: Array<{
    id: string;
    title: string;
    subjectName: string;
    examDate: string;
    timeSlot: string;
    room: string;
  }>;
  teacherComments: Array<{ source: string; text: string }>;
  templateSummary: string;
}

function shiftWeek(weekStart: string, deltaDays: number): string {
  const dt = new Date(`${weekStart}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export default function ParentWeeklyDigestPage() {
  const router = useRouter();
  const [digest, setDigest] = useState<WeeklyDigestData | null>(null);
  const [weekStart, setWeekStart] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDigest = useCallback(
    async (targetWeekStart?: string) => {
      if (!getStoredToken()) {
        router.replace('/login?next=/parent/weekly-digest');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const me = await fetchCurrentProfile();
        if (me.currentRole !== 'PARENT') {
          await switchSeededRoleSession('PARENT');
        }
        const qs = targetWeekStart ? `?weekStart=${encodeURIComponent(targetWeekStart)}` : '';
        const data = await apiJson<WeeklyDigestData>(`/parent/weekly-digest${qs}`);
        setDigest(data);
        setWeekStart(data.weekStart);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    void loadDigest();
  }, [loadDigest]);

  const handleCopy = async () => {
    if (!digest?.templateSummary) return;
    await navigator.clipboard.writeText(digest.templateSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-3">
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Hôm nay của con
          </Link>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <CalendarDays className="w-6 h-6 text-indigo-400" />
                Tóm tắt tuần học tập
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                {digest?.student
                  ? `${digest.student.fullName} · Lớp ${digest.student.className} · Tuần ${digest.weekLabel}`
                  : 'Tổng hợp chuyên cần, điểm số, bài tập và nhận xét theo mẫu chuẩn'}
              </p>
            </div>
            {weekStart && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadDigest(shiftWeek(weekStart, -7))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Tuần trước
                </button>
                <button
                  type="button"
                  onClick={() => void loadDigest(shiftWeek(weekStart, 7))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1"
                >
                  Tuần sau <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        {loading || !digest ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mx-auto mb-2" />
            Đang tổng hợp dữ liệu tuần...
          </div>
        ) : (
          <>
            {/* Template summary box */}
            <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-slate-900 text-sm">Bản tóm tắt ngắn gọn (ghép theo mẫu)</h2>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                >
                  {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Đã sao chép' : 'Sao chép bản tin'}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4 leading-relaxed">
                {digest.templateSummary}
              </pre>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Chuyên cần tuần</div>
                <div className="text-2xl font-bold text-emerald-600 mt-1">
                  {digest.attendance.ratePercent}%
                </div>
                <div className="text-[11px] text-slate-500">
                  Có mặt {digest.attendance.present}/{digest.attendance.total} buổi
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Đầu điểm mới</div>
                <div className="text-2xl font-bold text-blue-600 mt-1">{digest.grades.length}</div>
                <div className="text-[11px] text-slate-500">Cập nhật trong tuần</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Bài tập về nhà</div>
                <div className="text-2xl font-bold text-indigo-600 mt-1">
                  {digest.homeworks.completed}/{digest.homeworks.total}
                </div>
                <div className="text-[11px] text-slate-500">Đã hoàn thành</div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <div className="text-xs text-slate-500">Lịch thi 7 ngày tới</div>
                <div className="text-2xl font-bold text-amber-600 mt-1">
                  {digest.upcomingExams.length}
                </div>
                <div className="text-[11px] text-slate-500">Bài kiểm tra / thi</div>
              </div>
            </div>

            {/* Grades & Homeworks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  Điểm số mới trong tuần
                </h3>
                {digest.grades.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có đầu điểm mới trong tuần này.</p>
                ) : (
                  <div className="space-y-2">
                    {digest.grades.map((g) => (
                      <div
                        key={g.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            {g.subjectName} · {g.assessmentLabel}
                          </div>
                          {g.comment && <div className="text-slate-500 mt-0.5">{g.comment}</div>}
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold">
                          {g.score !== null ? g.score.toFixed(1) : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  Bài tập về nhà trong tuần
                </h3>
                {digest.homeworks.items.length === 0 ? (
                  <p className="text-xs text-slate-500">Không có bài tập nào trong tuần này.</p>
                ) : (
                  <div className="space-y-2">
                    {digest.homeworks.items.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-900">
                            [{h.subjectName}] {h.title}
                          </div>
                          {h.dueDate && (
                            <div className="text-slate-500 mt-0.5">
                              Hạn: {new Date(h.dueDate).toLocaleDateString('vi-VN')}
                            </div>
                          )}
                        </div>
                        <span
                          className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            h.completed
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {h.completed ? 'Đã xong' : 'Chưa xong'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Teacher Comments */}
            {digest.teacherComments.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-3 flex items-center gap-2">
                  <MessageSquareText className="w-4 h-4 text-teal-600" />
                  Nhận xét & Ghi chú của Giáo viên
                </h3>
                <div className="space-y-2">
                  {digest.teacherComments.map((c, idx) => (
                    <div key={idx} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                      <div className="font-semibold text-slate-800">{c.source}</div>
                      <p className="text-slate-600 mt-0.5">{c.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
