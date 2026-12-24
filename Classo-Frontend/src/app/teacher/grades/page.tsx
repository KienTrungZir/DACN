'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardPlus,
  Keyboard,
  Loader2,
  Lock,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { apiJson, fetchCurrentProfile, SemesterInfo } from '@/lib/api';

type ScoreColKey = 'ORAL' | 'MINUTE_15' | 'MINUTE_45' | 'MID_TERM' | 'FINAL_TERM';

const SCORE_COLUMNS: Array<{ key: ScoreColKey; label: string; weight: number }> = [
  { key: 'ORAL', label: 'Miệng', weight: 1 },
  { key: 'MINUTE_15', label: '15 phút', weight: 1 },
  { key: 'MINUTE_45', label: '45 phút', weight: 2 },
  { key: 'MID_TERM', label: 'Giữa kỳ', weight: 2 },
  { key: 'FINAL_TERM', label: 'Cuối kỳ', weight: 3 },
];

interface StudentGradeRow {
  studentId: string;
  rollNumber: number | null;
  studentCode: string;
  fullName: string;
  scores: Record<ScoreColKey, string>;
  originalScores: Record<ScoreColKey, number | null>;
  comment: string;
}

interface AssignmentOption {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
}

interface HomeworkRecord {
  id: string;
  title: string;
  dueDate: string | null;
  class: { id: string; name: string };
  subject: { id: string; name: string } | null;
}

function computeAverage(scores: Record<ScoreColKey, string>): { avg: number | null; rank: string } {
  let sum = 0;
  let weightSum = 0;
  for (const col of SCORE_COLUMNS) {
    const raw = scores[col.key]?.trim();
    if (!raw) continue;
    const num = Number(raw);
    if (!Number.isNaN(num) && num >= 0 && num <= 10) {
      sum += num * col.weight;
      weightSum += col.weight;
    }
  }
  if (weightSum === 0) return { avg: null, rank: 'Chưa xếp loại' };
  const avg = Math.round((sum / weightSum) * 10) / 10;
  let rank = 'Yếu';
  if (avg >= 8.0) rank = 'Giỏi';
  else if (avg >= 6.5) rank = 'Khá';
  else if (avg >= 5.0) rank = 'Trung bình';
  return { avg, rank };
}

function isCellInvalid(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  const num = Number(trimmed);
  return Number.isNaN(num) || num < 0 || num > 10;
}

export default function TeacherGradesPage() {
  const [tab, setTab] = useState<'GRADEBOOK' | 'HOMEWORK'>('GRADEBOOK');
  const [assignments, setAssignments] = useState<AssignmentOption[]>([]);
  const [semesters, setSemesters] = useState<SemesterInfo[]>([]);
  const [selectedPairIndex, setSelectedPairIndex] = useState(0);
  const [selectedSemesterId, setSelectedSemesterId] = useState('');

  const [rows, setRows] = useState<StudentGradeRow[]>([]);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editReason, setEditReason] = useState<string>('');
  const [lastSavedCell, setLastSavedCell] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Homework state
  const [homeworks, setHomeworks] = useState<HomeworkRecord[]>([]);
  const [hwTitle, setHwTitle] = useState('');
  const [hwDueDate, setHwDueDate] = useState('');

  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const init = async () => {
      try {
        const me = await fetchCurrentProfile();
        const sems = me.currentAcademicYear?.semesters ?? [];
        setSemesters(sems);
        const curSem = sems.find((s) => s.isCurrent) ?? sems[0];
        if (curSem) setSelectedSemesterId(curSem.id);

        const pairs: AssignmentOption[] = (me.teacherProfile?.assignments ?? []).map((a) => ({
          classId: a.class.id,
          className: a.class.name,
          subjectId: a.subject.id,
          subjectName: a.subject.name,
        }));

        if (pairs.length === 0) {
          const allAssigns = await apiJson<any[]>('/assignments');
          for (const a of allAssigns) {
            pairs.push({
              classId: a.class.id,
              className: a.class.name,
              subjectId: a.subject.id,
              subjectName: a.subject.name,
            });
          }
        }
        setAssignments(pairs);
        if (pairs.length === 0) setLoading(false);

        const hwList = await apiJson<HomeworkRecord[]>('/learning/homeworks');
        setHomeworks(hwList);
      } catch (err) {
        setBanner({ type: 'err', text: (err as Error).message });
        setLoading(false);
      }
    };
    void init();
  }, []);

  const currentPair = assignments[selectedPairIndex];

  const loadGradeSheet = useCallback(async () => {
    if (!currentPair || !selectedSemesterId) return;
    setLoading(true);
    setBanner(null);
    try {
      const sheet = await apiJson<{
        isLocked: boolean;
        rows: Array<{
          studentId: string;
          rollNumber: number | null;
          studentCode: string;
          fullName: string;
          scores: Partial<Record<ScoreColKey, number | null>>;
          comment: string;
        }>;
      }>(
        `/grades/sheet?classId=${currentPair.classId}&subjectId=${currentPair.subjectId}&semesterId=${selectedSemesterId}`,
      );

      setIsLocked(Boolean(sheet.isLocked));
      setRows(
        (sheet.rows ?? []).map((r) => {
          const strScores = {} as Record<ScoreColKey, string>;
          const origScores = {} as Record<ScoreColKey, number | null>;
          for (const col of SCORE_COLUMNS) {
            const v = r.scores?.[col.key];
            origScores[col.key] = typeof v === 'number' ? v : null;
            strScores[col.key] = typeof v === 'number' ? String(v) : '';
          }
          return {
            studentId: r.studentId,
            rollNumber: r.rollNumber,
            studentCode: r.studentCode,
            fullName: r.fullName,
            scores: strScores,
            originalScores: origScores,
            comment: r.comment || '',
          };
        }),
      );
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [currentPair, selectedSemesterId]);

  useEffect(() => {
    void loadGradeSheet();
  }, [loadGradeSheet]);

  const handleScoreChange = (rowIdx: number, colKey: ScoreColKey, value: string) => {
    setRows((prev) =>
      prev.map((r, idx) =>
        idx === rowIdx ? { ...r, scores: { ...r.scores, [colKey]: value } } : r,
      ),
    );
  };

  const handleCommentChange = (rowIdx: number, value: string) => {
    setRows((prev) => prev.map((r, idx) => (idx === rowIdx ? { ...r, comment: value } : r)));
  };

  const focusCell = (r: number, c: number) => {
    const target = cellRefs.current[`${r}-${c}`];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number,
  ) => {
    const maxRow = rows.length - 1;
    const maxCol = SCORE_COLUMNS.length;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (rowIdx < maxRow) focusCell(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (rowIdx > 0) focusCell(rowIdx - 1, colIdx);
    } else if (e.key === 'ArrowRight') {
      const input = e.currentTarget;
      if (input.selectionStart === input.value.length && colIdx < maxCol) {
        e.preventDefault();
        focusCell(rowIdx, colIdx + 1);
      }
    } else if (e.key === 'ArrowLeft') {
      const input = e.currentTarget;
      if (input.selectionStart === 0 && colIdx > 0) {
        e.preventDefault();
        focusCell(rowIdx, colIdx - 1);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      setLastSavedCell(`${rowIdx}-${colIdx}`);
      setTimeout(() => setLastSavedCell(null), 700);
      if (rowIdx < maxRow) {
        focusCell(rowIdx + 1, colIdx);
      } else if (colIdx < maxCol) {
        focusCell(0, colIdx + 1);
      }
    }
  };

  const hasAnyError = rows.some((r) =>
    SCORE_COLUMNS.some((c) => isCellInvalid(r.scores[c.key])),
  );

  const hasModifiedSavedScore = rows.some((r) =>
    SCORE_COLUMNS.some((c) => {
      const prev = r.originalScores[c.key];
      if (prev === null) return false;
      const raw = r.scores[c.key].trim();
      const next = raw === '' ? null : Number(raw);
      return prev !== next;
    }),
  );

  const handleSaveAll = async () => {
    if (!currentPair || !selectedSemesterId || hasAnyError || isLocked || rows.length === 0) return;

    if (hasModifiedSavedScore && !editReason.trim()) {
      setBanner({
        type: 'err',
        text: 'Bạn vừa sửa điểm số đã lưu trước đó — vui lòng nhập "Lý do sửa điểm" để ghi Nhật ký kiểm toán (Audit Log).',
      });
      return;
    }

    setSaving(true);
    setBanner(null);

    try {
      const entries: Array<{
        studentId: string;
        assessmentType: ScoreColKey;
        score: number | null;
        comment?: string;
        reason?: string;
      }> = [];

      for (const row of rows) {
        for (const col of SCORE_COLUMNS) {
          const raw = row.scores[col.key].trim();
          const score = raw === '' ? null : Number(raw);
          entries.push({
            studentId: row.studentId,
            assessmentType: col.key,
            score,
            comment: row.comment.trim() || undefined,
            reason: editReason.trim() || undefined,
          });
        }
      }

      const res = await apiJson<{
        className: string;
        subjectName: string;
        auditedChanges: number;
      }>('/grades/bulk', {
        method: 'POST',
        body: JSON.stringify({
          classId: currentPair.classId,
          subjectId: currentPair.subjectId,
          semesterId: selectedSemesterId,
          entries,
        }),
      });

      setEditReason('');
      setBanner({
        type: 'ok',
        text: `Đã lưu bảng điểm môn ${res.subjectName} lớp ${res.className} vào PostgreSQL (${res.auditedChanges} thay đổi ghi vào Audit Trail)!`,
      });
      await loadGradeSheet();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPair || !hwTitle.trim()) return;
    setBanner(null);
    try {
      await apiJson('/learning/homeworks', {
        method: 'POST',
        body: JSON.stringify({
          classId: currentPair.classId,
          subjectId: currentPair.subjectId,
          title: hwTitle.trim(),
          dueDate: hwDueDate || undefined,
        }),
      });
      setHwTitle('');
      setHwDueDate('');
      const hwList = await apiJson<HomeworkRecord[]>('/learning/homeworks');
      setHomeworks(hwList);
      setBanner({
        type: 'ok',
        text: `Đã giao bài tập môn ${currentPair.subjectName} cho lớp ${currentPair.className} vào PostgreSQL!`,
      });
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDeleteHomework = async (id: string) => {
    try {
      await apiJson(`/learning/homeworks/${id}`, { method: 'DELETE' });
      setHomeworks((prev) => prev.filter((h) => h.id !== id));
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const computedRows = rows.map((r) => ({ ...r, ...computeAverage(r.scores) }));
  const validAverages = computedRows.map((r) => r.avg).filter((v): v is number => v !== null);
  const classAvg =
    validAverages.length > 0
      ? Math.round((validAverages.reduce((a, b) => a + b, 0) / validAverages.length) * 10) / 10
      : 0;
  const goodRate =
    validAverages.length > 0
      ? Math.round(
          (computedRows.filter((r) => r.rank === 'Giỏi' || r.rank === 'Khá').length /
            validAverages.length) *
            100,
        )
      : 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header & Controls */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab('GRADEBOOK')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                tab === 'GRADEBOOK' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Sổ điểm điện tử
            </button>
            <button
              type="button"
              onClick={() => setTab('HOMEWORK')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                tab === 'HOMEWORK' ? 'bg-emerald-600 text-white' : 'text-slate-600'
              }`}
            >
              Giao bài tập về nhà ({homeworks.length})
            </button>
          </div>

          <div>
            <select
              value={selectedPairIndex}
              onChange={(e) => setSelectedPairIndex(Number(e.target.value))}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-slate-50"
            >
              {assignments.map((a, idx) => (
                <option key={`${a.classId}-${a.subjectId}`} value={idx}>
                  Lớp {a.className} · Môn {a.subjectName}
                </option>
              ))}
            </select>
          </div>

          {tab === 'GRADEBOOK' && (
            <div>
              <select
                value={selectedSemesterId}
                onChange={(e) => setSelectedSemesterId(e.target.value)}
                className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-slate-50"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {tab === 'GRADEBOOK' && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-100">
              <Keyboard className="w-4 h-4" />
              <span>Dùng ↑ ↓ ← → di chuyển ô · Enter xuống dòng</span>
            </div>

            <button
              type="button"
              disabled={hasAnyError || isLocked || saving || rows.length === 0}
              onClick={handleSaveAll}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-rose-400 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isLocked ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>
                {isLocked
                  ? 'Sổ điểm đã khóa'
                  : hasAnyError
                  ? 'Có ô điểm sai (0-10)'
                  : 'Lưu Bảng Điểm vào DB'}
              </span>
            </button>
          </div>
        )}
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center gap-3 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {banner.type === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="font-medium">{banner.text}</span>
        </div>
      )}

      {tab === 'HOMEWORK' ? (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateHomework}
            className="bg-white p-5 rounded-2xl border border-slate-200/80 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nội dung bài tập giao cho Lớp {currentPair?.className} ({currentPair?.subjectName}) *
              </label>
              <input
                required
                placeholder="VD: Hoàn thành bài tập 1-5 trang 68 SGK..."
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hạn nộp</label>
              <input
                type="date"
                value={hwDueDate}
                onChange={(e) => setHwDueDate(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <button
              type="submit"
              className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Giao bài tập
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
            {homeworks.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Chưa có bài tập về nhà nào được giao trong CSDL.
              </div>
            ) : (
              homeworks.map((hw) => (
                <div key={hw.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <ClipboardPlus className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-emerald-700">
                        Lớp {hw.class.name} · {hw.subject?.name || 'Bài tập'}
                        {hw.dueDate
                          ? ` · Hạn: ${new Date(hw.dueDate).toLocaleDateString('vi-VN')}`
                          : ''}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">{hw.title}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHomework(hw.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <>
          {isLocked ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-center gap-3">
              <Lock className="w-5 h-5 text-rose-600 shrink-0" />
              <span className="font-medium">
                Sổ điểm học kỳ này đã bị Ban Giám Hiệu khóa trong PostgreSQL. Chế độ hiện tại là{' '}
                <strong>Chỉ đọc (Read-only)</strong>.
              </span>
            </div>
          ) : (
            <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-xs font-semibold text-slate-600 shrink-0">
                Lý do sửa điểm {hasModifiedSavedScore ? '(Bắt buộc vì có sửa điểm cũ *)' : '(ghi Audit Log)'}:
              </span>
              <input
                type="text"
                placeholder="Ví dụ: Cập nhật điểm phúc khảo / nhập bổ sung..."
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                className={`flex-1 px-3 py-1.5 text-xs bg-slate-50 border rounded-lg focus:outline-none ${
                  hasModifiedSavedScore && !editReason.trim()
                    ? 'border-amber-400 bg-amber-50/40'
                    : 'border-slate-200 focus:border-blue-500'
                }`}
              />
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">Sĩ số lớp</div>
                <div className="text-xl font-bold text-slate-900">{rows.length} HS</div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">
                  ĐTB Trung bình lớp
                </div>
                <div className="text-xl font-bold text-emerald-600">{classAvg || '—'}</div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">
                  Tỷ lệ Khá / Giỏi
                </div>
                <div className="text-xl font-bold text-indigo-600">{goodRate}%</div>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-500 uppercase">
                  Trạng thái sổ
                </div>
                <div
                  className={`text-sm font-bold flex items-center gap-1 mt-0.5 ${
                    isLocked ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />{' '}
                  {isLocked ? 'BGH đã khóa sổ' : 'Đang mở nhập điểm'}
                </div>
              </div>
            </div>
          </div>

          {/* Excel-Like Grid */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            {loading ? (
              <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                <span>Đang tải bảng điểm từ PostgreSQL...</span>
              </div>
            ) : rows.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Lớp học này chưa có học sinh trong CSDL.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wider">
                      <th className="py-3 px-3 text-center w-12">STT</th>
                      <th className="py-3 px-4 w-48">Học Sinh</th>
                      {SCORE_COLUMNS.map((col) => (
                        <th key={col.key} className="py-3 px-2 text-center w-24">
                          <div>{col.label}</div>
                          <div className="text-[10px] font-normal text-blue-300">
                            HS {col.weight}
                          </div>
                        </th>
                      ))}
                      <th className="py-3 px-3 text-center w-24 bg-slate-800">ĐTB Môn</th>
                      <th className="py-3 px-3 text-center w-28 bg-slate-800">Xếp Loại</th>
                      <th className="py-3 px-4 min-w-[200px]">Nhận xét giáo viên</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {computedRows.map((row, rowIdx) => (
                      <tr key={row.studentId} className="hover:bg-blue-50/30 transition">
                        <td className="py-2 px-3 text-center font-mono text-xs text-slate-500">
                          {String(row.rollNumber ?? rowIdx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-2 px-4">
                          <div className="font-semibold text-slate-900 text-xs">{row.fullName}</div>
                          <div className="text-[11px] font-mono text-slate-400">
                            {row.studentCode}
                          </div>
                        </td>

                        {SCORE_COLUMNS.map((col, colIdx) => {
                          const val = row.scores[col.key];
                          const invalid = isCellInvalid(val);
                          const justSaved = lastSavedCell === `${rowIdx}-${colIdx}`;
                          return (
                            <td key={col.key} className="p-1.5 text-center">
                              <input
                                ref={(el) => {
                                  cellRefs.current[`${rowIdx}-${colIdx}`] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                disabled={isLocked}
                                value={val}
                                onChange={(e) => handleScoreChange(rowIdx, col.key, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, rowIdx, colIdx)}
                                className={`w-full text-center py-1.5 px-1 rounded-lg border text-sm font-mono font-bold transition focus:outline-none focus:ring-2 ${
                                  invalid
                                    ? 'bg-rose-50 border-rose-500 text-rose-700 focus:ring-rose-500/30'
                                    : justSaved
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 focus:ring-emerald-500/30'
                                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-blue-500 focus:ring-blue-500/20'
                                }`}
                              />
                            </td>
                          );
                        })}

                        <td className="py-2 px-3 text-center bg-slate-50/70 font-extrabold text-sm text-blue-700">
                          {row.avg !== null ? row.avg.toFixed(1) : '—'}
                        </td>

                        <td className="py-2 px-3 text-center bg-slate-50/70">
                          <span
                            className={`whitespace-nowrap inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              row.rank === 'Giỏi'
                                ? 'bg-emerald-100 text-emerald-700'
                                : row.rank === 'Khá'
                                ? 'bg-blue-100 text-blue-700'
                                : row.rank === 'Trung bình'
                                ? 'bg-amber-100 text-amber-700'
                                : row.rank === 'Yếu'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {row.rank}
                          </span>
                        </td>

                        <td className="p-1.5">
                          <input
                            ref={(el) => {
                              cellRefs.current[`${rowIdx}-${SCORE_COLUMNS.length}`] = el;
                            }}
                            type="text"
                            disabled={isLocked}
                            placeholder={isLocked ? 'Sổ đã khóa' : 'Nhập nhận xét...'}
                            value={row.comment}
                            onChange={(e) => handleCommentChange(rowIdx, e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, rowIdx, SCORE_COLUMNS.length)}
                            className="w-full py-1.5 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 disabled:opacity-60"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
