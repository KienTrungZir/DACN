'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import {
  apiJson,
  computeRankFromAverage,
  fetchCurrentProfile,
  getStoredToken,
  SemesterInfo,
  switchSeededRoleSession,
} from '@/lib/api';

interface SubjectGradeItem {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  scores: Partial<Record<'ORAL' | 'MINUTE_15' | 'MINUTE_45' | 'MID_TERM' | 'FINAL_TERM', number | null>>;
  comment: string;
  average: number | null;
  rank: string;
}

interface ChildGradeReport {
  studentId: string;
  studentCode: string;
  fullName: string;
  className: string;
  subjects: SubjectGradeItem[];
}

export default function ParentGradesPage() {
  const router = useRouter();
  const [semesters, setSemesters] = useState<SemesterInfo[]>([]);
  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [childrenReports, setChildrenReports] = useState<ChildGradeReport[]>([]);
  const [selectedChildIdx, setSelectedChildIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGrades = useCallback(
    async (semId?: string) => {
      if (!getStoredToken()) {
        router.replace('/login?next=/parent/grades');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        let me = await fetchCurrentProfile();
        if (me.currentRole !== 'PARENT') {
          await switchSeededRoleSession('PARENT');
          me = await fetchCurrentProfile();
        }
        const sems = me.currentAcademicYear?.semesters ?? [];
        setSemesters(sems);
        const targetSem = semId || selectedSemId || sems.find((s) => s.isCurrent)?.id || sems[0]?.id || '';
        if (targetSem && !selectedSemId) {
          setSelectedSemId(targetSem);
        }

        const data = await apiJson<ChildGradeReport[]>(
          `/grades/my-children${targetSem ? `?semesterId=${targetSem}` : ''}`,
        );
        setChildrenReports(data);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [router, selectedSemId],
  );

  useEffect(() => {
    void loadGrades();
  }, [loadGrades]);

  const activeReport = childrenReports[selectedChildIdx] ?? childrenReports[0] ?? null;
  const subjects = activeReport?.subjects ?? [];
  const validAvgs = subjects.map((s) => s.average).filter((v): v is number => v !== null);
  const overallAvgNum =
    validAvgs.length > 0
      ? Math.round((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length) * 10) / 10
      : null;
  const overallRankInfo = computeRankFromAverage(overallAvgNum);
  const currentSemName = semesters.find((s) => s.id === selectedSemId)?.name || 'Học kỳ hiện tại';

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/parent"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Trang chủ Phụ huynh</span>
            </Link>

            {semesters.length > 0 && (
              <select
                value={selectedSemId}
                onChange={(e) => {
                  setSelectedSemId(e.target.value);
                  void loadGrades(e.target.value);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold text-white"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-6 h-6 text-blue-400" />
                <h1 className="text-2xl font-bold">Bảng Điểm &amp; Nhận Xét Học Tập</h1>
              </div>
              {activeReport && (
                <p className="text-xs text-slate-300 mt-1">
                  Học sinh: <strong>{activeReport.fullName}</strong> ({activeReport.studentCode}) · Lớp{' '}
                  <strong>{activeReport.className}</strong> · {currentSemName}
                </p>
              )}
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-blue-600/20 border border-blue-400/30 flex items-center gap-2.5">
              <Award className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase text-blue-200 font-bold">Điểm TB Chung</div>
                <div className="text-lg font-extrabold text-white">
                  {overallAvgNum !== null ? `${overallAvgNum.toFixed(1)} · ${overallRankInfo.rank}` : 'Chưa có điểm'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-4">
        {childrenReports.length > 1 && (
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80 flex gap-2">
            {childrenReports.map((c, idx) => (
              <button
                key={c.studentId}
                type="button"
                onClick={() => setSelectedChildIdx(idx)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  selectedChildIdx === idx ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {c.fullName} ({c.className})
              </button>
            ))}
          </div>
        )}

        {loading ? (
          <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang tải bảng điểm của con từ PostgreSQL...</span>
          </div>
        ) : error ? (
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        ) : subjects.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400 text-sm">
            Học kỳ này giáo viên chưa nhập điểm cho học sinh trong CSDL.
          </div>
        ) : (
          subjects.map((sub) => {
            const rankMeta = computeRankFromAverage(sub.average);
            return (
              <div
                key={sub.subjectId}
                className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <h2 className="font-bold text-slate-900 text-base">{sub.subjectName}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-extrabold text-blue-700">
                      {sub.average !== null ? sub.average.toFixed(1) : '—'}
                    </span>
                    <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-bold ${rankMeta.badgeClass}`}>
                      {rankMeta.rank}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2 text-center">
                  {[
                    { k: 'ORAL' as const, lbl: 'Miệng' },
                    { k: 'MINUTE_15' as const, lbl: '15 phút' },
                    { k: 'MINUTE_45' as const, lbl: '45 phút' },
                    { k: 'MID_TERM' as const, lbl: 'Giữa kỳ' },
                    { k: 'FINAL_TERM' as const, lbl: 'Cuối kỳ' },
                  ].map((col) => {
                    const v = sub.scores[col.k];
                    return (
                      <div
                        key={col.k}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60"
                      >
                        <div className="text-[10px] font-semibold text-slate-500 uppercase">
                          {col.lbl}
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-0.5 font-mono">
                          {v !== null && v !== undefined ? v : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {sub.comment && (
                  <div className="text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-100">
                    <strong>Nhận xét của GV:</strong> {sub.comment}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
