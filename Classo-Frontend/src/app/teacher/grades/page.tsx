'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Keyboard,
  Lock,
  Save,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  appendDemoAuditLog,
  GRADES_STORAGE_KEY,
  loadLockedSemesters,
} from '@/lib/demo-sync';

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
  rollNumber: number;
  studentCode: string;
  fullName: string;
  scores: Record<ScoreColKey, string>;
  comment: string;
}

const INITIAL_ROWS: Record<string, StudentGradeRow[]> = {
  '10A1-TOAN': [
    {
      studentId: 'stu-1',
      rollNumber: 1,
      studentCode: 'HS2026-001',
      fullName: 'Trần Văn C',
      scores: { ORAL: '9', MINUTE_15: '9.5', MINUTE_45: '8.5', MID_TERM: '8.5', FINAL_TERM: '9' },
      comment: 'Con học rất chăm, tư duy logic tốt',
    },
    {
      studentId: 'stu-2',
      rollNumber: 2,
      studentCode: 'HS2026-002',
      fullName: 'Nguyễn Minh Anh',
      scores: { ORAL: '8', MINUTE_15: '8.5', MINUTE_45: '8', MID_TERM: '7.5', FINAL_TERM: '8.5' },
      comment: 'Tiếp thu nhanh, trình bày sạch sẽ',
    },
    {
      studentId: 'stu-3',
      rollNumber: 3,
      studentCode: 'HS2026-003',
      fullName: 'Lê Hoàng Bảo',
      scores: { ORAL: '7', MINUTE_15: '6.5', MINUTE_45: '7', MID_TERM: '6.5', FINAL_TERM: '7' },
      comment: 'Cần rèn thêm phần hình học không gian',
    },
    {
      studentId: 'stu-4',
      rollNumber: 4,
      studentCode: 'HS2026-004',
      fullName: 'Phạm Thảo Vy',
      scores: { ORAL: '9.5', MINUTE_15: '9', MINUTE_45: '9.5', MID_TERM: '9', FINAL_TERM: '9.5' },
      comment: 'Xuất sắc, tích cực phát biểu',
    },
    {
      studentId: 'stu-5',
      rollNumber: 5,
      studentCode: 'HS2026-005',
      fullName: 'Đỗ Tuấn Kiệt',
      scores: { ORAL: '6', MINUTE_15: '5.5', MINUTE_45: '6', MID_TERM: '5.5', FINAL_TERM: '' },
      comment: 'Chú ý làm đủ bài tập về nhà',
    },
  ],
  '10A1-VAN': [
    {
      studentId: 'stu-1',
      rollNumber: 1,
      studentCode: 'HS2026-001',
      fullName: 'Trần Văn C',
      scores: { ORAL: '8', MINUTE_15: '8', MINUTE_45: '8.5', MID_TERM: '8', FINAL_TERM: '8.5' },
      comment: 'Diễn đạt mạch lạc, giàu cảm xúc',
    },
    {
      studentId: 'stu-2',
      rollNumber: 2,
      studentCode: 'HS2026-002',
      fullName: 'Nguyễn Minh Anh',
      scores: { ORAL: '9', MINUTE_15: '9', MINUTE_45: '8.5', MID_TERM: '9', FINAL_TERM: '9' },
      comment: 'Có năng khiếu viết văn nghị luận',
    },
  ],
};

const STORAGE_SYNC_COMMENT = GRADES_STORAGE_KEY;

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
  if (weightSum === 0) return { avg: null, rank: 'Chưa đủ' };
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
  const [selectedClass, setSelectedClass] = useState<'10A1' | '10A2'>('10A1');
  const [selectedSubject, setSelectedSubject] = useState<'TOAN' | 'VAN'>('TOAN');
  const [selectedSemester, setSelectedSemester] = useState<'HK1' | 'HK2'>('HK1');
  const [rows, setRows] = useState<StudentGradeRow[]>(INITIAL_ROWS['10A1-TOAN']);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [lastSavedCell, setLastSavedCell] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [editReason, setEditReason] = useState<string>('');

  // Refs for Excel-like keyboard navigation [rowIndex][colIndex] (0..4 scores, 5 comment)
  const cellRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const key = `${selectedClass}-${selectedSubject}`;
    setRows(INITIAL_ROWS[key] || INITIAL_ROWS['10A1-TOAN']);
    setSavedToast(null);
    setIsLocked(loadLockedSemesters().includes(selectedSemester));
  }, [selectedClass, selectedSubject, selectedSemester]);

  const syncGradesToLocal = (nextRows: StudentGradeRow[]) => {
    if (typeof window === 'undefined') return;
    const tranVanC = nextRows.find((r) => r.studentCode === 'HS2026-001');
    if (tranVanC) {
      const existingRaw = window.localStorage.getItem(GRADES_STORAGE_KEY);
      const existing = existingRaw ? JSON.parse(existingRaw) : {};
      existing[selectedSubject] = {
        subjectName: selectedSubject === 'TOAN' ? 'Toán học' : 'Ngữ Văn',
        scores: tranVanC.scores,
        comment: tranVanC.comment,
        ...computeAverage(tranVanC.scores),
        updatedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      };
      window.localStorage.setItem(GRADES_STORAGE_KEY, JSON.stringify(existing));
    }
  };

  const handleScoreChange = (rowIdx: number, colKey: ScoreColKey, value: string) => {
    setRows((prev) => {
      const next = prev.map((r, idx) =>
        idx === rowIdx ? { ...r, scores: { ...r.scores, [colKey]: value } } : r,
      );
      return next;
    });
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
    const maxCol = SCORE_COLUMNS.length; // 0..4 scores, 5 comment

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (rowIdx < maxRow) focusCell(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (rowIdx > 0) focusCell(rowIdx - 1, colIdx);
    } else if (e.key === 'ArrowRight') {
      // Only jump column if cursor is at end or whole text selected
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
      syncGradesToLocal(rows);
      setLastSavedCell(`${rowIdx}-${colIdx}`);
      setTimeout(() => setLastSavedCell(null), 900);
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

  const handleSaveAll = () => {
    if (hasAnyError || isLocked) return;
    syncGradesToLocal(rows);
    appendDemoAuditLog({
      action: 'UPDATE_GRADE',
      actorName: 'Nguyễn Văn A',
      actorRole: 'GV Bộ môn',
      entity: `Sổ điểm ${selectedSubject === 'TOAN' ? 'Toán học' : 'Ngữ Văn'} lớp ${selectedClass} (${selectedSemester})`,
      oldSummary: 'Bản trước',
      newSummary: `Lưu ${rows.length} học sinh`,
      reason: editReason.trim() || 'Cập nhật điểm định kỳ',
    });
    setEditReason('');
    setSavedToast(
      `Đã lưu bảng điểm môn ${selectedSubject === 'TOAN' ? 'Toán học' : 'Ngữ Văn'} lớp ${selectedClass} (${rows.length} học sinh), ghi Nhật ký kiểm toán & đồng bộ tới Phụ huynh!`,
    );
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
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Lớp giảng dạy
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value as '10A1' | '10A2')}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-slate-50"
            >
              <option value="10A1">Lớp 10A1</option>
              <option value="10A2">Lớp 10A2</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Môn học
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value as 'TOAN' | 'VAN')}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-slate-50"
            >
              <option value="TOAN">Toán học</option>
              <option value="VAN">Ngữ Văn</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Học kỳ
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value as 'HK1' | 'HK2')}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold bg-slate-50"
            >
              <option value="HK1">Học kỳ 1 (2026-2027)</option>
              <option value="HK2">Học kỳ 2 (2026-2027)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-100">
            <Keyboard className="w-4 h-4" />
            <span>Dùng ↑ ↓ ← → di chuyển ô · Enter lưu &amp; xuống dòng</span>
          </div>

          <button
            type="button"
            disabled={hasAnyError || isLocked}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-rose-400 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            {isLocked ? <Lock className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>
              {isLocked ? 'Sổ điểm đã khóa' : hasAnyError ? 'Có ô điểm sai (0-10)' : 'Lưu Bảng Điểm'}
            </span>
          </button>
        </div>
      </div>

      {isLocked ? (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-center gap-3">
          <Lock className="w-5 h-5 text-rose-600 shrink-0" />
          <span className="font-medium">
            Sổ điểm {selectedSemester === 'HK1' ? 'Học kỳ 1' : 'Học kỳ 2'} đã bị Ban Giám Hiệu khóa. Chế độ hiện tại là <strong>Chỉ đọc (Read-only)</strong>.
          </span>
        </div>
      ) : (
        <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-xs font-semibold text-slate-600 shrink-0">
            Lý do sửa điểm (ghi Audit Log):
          </span>
          <input
            type="text"
            placeholder="Ví dụ: Cập nhật điểm phúc khảo / nhập bổ sung..."
            value={editReason}
            onChange={(e) => setEditReason(e.target.value)}
            className="flex-1 px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
          />
        </div>
      )}

      {savedToast && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-medium">{savedToast}</span>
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
            <div className="text-[11px] font-semibold text-slate-500 uppercase">ĐTB Trung bình lớp</div>
            <div className="text-xl font-bold text-emerald-600">{classAvg || '—'}</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Tỷ lệ Khá / Giỏi</div>
            <div className="text-xl font-bold text-indigo-600">{goodRate}%</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Trạng thái sổ</div>
            <div
              className={`text-sm font-bold flex items-center gap-1 mt-0.5 ${
                isLocked ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              <Lock className="w-3.5 h-3.5" /> {isLocked ? 'BGH đã khóa sổ' : 'Đang mở nhập điểm'}
            </div>
          </div>
        </div>
      </div>

      {/* Excel-Like Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-900 text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="py-3 px-3 text-center w-12">STT</th>
                <th className="py-3 px-4 w-48">Học Sinh</th>
                {SCORE_COLUMNS.map((col) => (
                  <th key={col.key} className="py-3 px-2 text-center w-24">
                    <div>{col.label}</div>
                    <div className="text-[10px] font-normal text-blue-300">HS {col.weight}</div>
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
                    {String(row.rollNumber).padStart(2, '0')}
                  </td>
                  <td className="py-2 px-4">
                    <div className="font-semibold text-slate-900 text-xs">{row.fullName}</div>
                    <div className="text-[11px] font-mono text-slate-400">{row.studentCode}</div>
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
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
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
                      className="w-full py-1.5 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
