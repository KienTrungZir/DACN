'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, BookOpen, GraduationCap } from 'lucide-react';
import { GRADES_STORAGE_KEY } from '@/lib/demo-sync';

interface ParentSubjectGrade {
  subjectName: string;
  scores: Record<string, string>;
  avg: number | null;
  rank: string;
  comment: string;
}

const DEFAULT_GRADES: ParentSubjectGrade[] = [
  {
    subjectName: 'Toán học',
    scores: { ORAL: '9', MINUTE_15: '9.5', MINUTE_45: '8.5', MID_TERM: '8.5', FINAL_TERM: '9' },
    avg: 8.9,
    rank: 'Giỏi',
    comment: 'Con học rất chăm, tư duy logic tốt',
  },
  {
    subjectName: 'Ngữ Văn',
    scores: { ORAL: '8', MINUTE_15: '8', MINUTE_45: '8.5', MID_TERM: '8', FINAL_TERM: '8.5' },
    avg: 8.3,
    rank: 'Giỏi',
    comment: 'Diễn đạt mạch lạc, giàu cảm xúc',
  },
  {
    subjectName: 'Tiếng Anh',
    scores: { ORAL: '9', MINUTE_15: '9', MINUTE_45: '9', MID_TERM: '8.5', FINAL_TERM: '9' },
    avg: 8.9,
    rank: 'Giỏi',
    comment: 'Phát âm chuẩn, tự tin giao tiếp',
  },
];

export default function ParentGradesPage() {
  const [subjects, setSubjects] = useState<ParentSubjectGrade[]>(DEFAULT_GRADES);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(GRADES_STORAGE_KEY);
      if (!raw) return;
      const synced = JSON.parse(raw);
      setSubjects((prev) =>
        prev.map((s) => {
          if (s.subjectName === 'Toán học' && synced.TOAN) return synced.TOAN;
          if (s.subjectName === 'Ngữ Văn' && synced.VAN) return synced.VAN;
          return s;
        }),
      );
    } catch {
      // ignore invalid cache
    }
  }, []);

  const validAvgs = subjects.map((s) => s.avg).filter((v): v is number => v !== null);
  const overallGpa =
    validAvgs.length > 0
      ? (validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length).toFixed(1)
      : '—';

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-3">
          <div className="flex items-center justify-between">
            <Link
              href="/parent"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Trang chủ Phụ huynh</span>
            </Link>
            <Link
              href="/teacher/grades"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300"
            >
              Mở Sổ điểm Giáo viên
            </Link>
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2">
                <GraduationCap className="w-6 h-6 text-blue-400" />
                <h1 className="text-2xl font-bold">Bảng Điểm &amp; Nhận Xét Học Tập</h1>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Học sinh: <strong>Trần Văn C</strong> · Lớp <strong>10A1</strong> · Học kỳ 1 (2026-2027)
              </p>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-blue-600/20 border border-blue-400/30 flex items-center gap-2.5">
              <Award className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase text-blue-200 font-bold">Điểm TB Chung</div>
                <div className="text-lg font-extrabold text-white">{overallGpa} · Học lực Giỏi</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-4">
        {subjects.map((sub) => (
          <div
            key={sub.subjectName}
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
                  {sub.avg !== null ? sub.avg.toFixed(1) : '—'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
                  {sub.rank}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                { k: 'ORAL', lbl: 'Miệng' },
                { k: 'MINUTE_15', lbl: '15 phút' },
                { k: 'MINUTE_45', lbl: '45 phút' },
                { k: 'MID_TERM', lbl: 'Giữa kỳ' },
                { k: 'FINAL_TERM', lbl: 'Cuối kỳ' },
              ].map((col) => (
                <div key={col.k} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase">{col.lbl}</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5 font-mono">
                    {sub.scores[col.k] || '—'}
                  </div>
                </div>
              ))}
            </div>

            {sub.comment && (
              <div className="text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-xl border border-slate-100">
                <strong>Nhận xét của GV:</strong> {sub.comment}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
