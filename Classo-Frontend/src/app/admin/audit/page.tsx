'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface SemesterItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface SchoolCurrentResponse {
  id: string;
  name: string;
  settings?: { lockedSemesters?: string[] } | null;
  academicYears: Array<{
    id: string;
    name: string;
    isCurrent: boolean;
    semesters: SemesterItem[];
  }>;
}

interface AnalyticsResponse {
  totals: {
    gioi: number;
    kha: number;
    trungBinh: number;
    yeu: number;
    ungraded: number;
    totalStudents: number;
  };
  rates: {
    gioi: number;
    kha: number;
    trungBinh: number;
    yeu: number;
  };
  byClass: Array<{
    classId: string;
    className: string;
    gradeLevel: number;
    totalStudents: number;
    gioi: number;
    kha: number;
    trungBinh: number;
    yeu: number;
    ungraded: number;
  }>;
}

interface AuditLogRecord {
  id: string;
  action: string;
  entityName: string;
  entityId: string | null;
  oldValue: any;
  newValue: any;
  ipAddress: string | null;
  createdAt: string;
  actor: { id: string; fullName: string; phone: string } | null;
}

const ACTION_BADGE: Record<string, { label: string; cls: string }> = {
  UPDATE_GRADE: { label: 'Sửa điểm', cls: 'bg-amber-100 text-amber-800' },
  LOCK_GRADEBOOK: { label: 'Khóa sổ điểm', cls: 'bg-rose-100 text-rose-800' },
  UNLOCK_GRADEBOOK: { label: 'Mở khóa sổ', cls: 'bg-emerald-100 text-emerald-800' },
  EXPORT_STUDENTS: { label: 'Xuất Excel', cls: 'bg-blue-100 text-blue-800' },
  IMPORT_STUDENTS: { label: 'Import Excel', cls: 'bg-cyan-100 text-cyan-800' },
  APPROVE_LEAVE: { label: 'Duyệt đơn nghỉ', cls: 'bg-indigo-100 text-indigo-800' },
  REJECT_LEAVE: { label: 'Từ chối đơn', cls: 'bg-slate-200 text-slate-700' },
  SEND_NOTIFICATION: { label: 'Phát thông báo', cls: 'bg-violet-100 text-violet-800' },
  UPDATE_TIMETABLE: { label: 'Cập nhật TKB', cls: 'bg-teal-100 text-teal-800' },
  CREATE_FEED_POST: { label: 'Đăng bảng tin', cls: 'bg-sky-100 text-sky-800' },
  UPDATE_SCHOOL_SETTINGS: { label: 'Sửa cài đặt', cls: 'bg-slate-200 text-slate-800' },
  DELETE_STUDENT: { label: 'Xóa hồ sơ HS', cls: 'bg-rose-100 text-rose-800' },
};

export default function AdminAuditPage() {
  const [semesters, setSemesters] = useState<SemesterItem[]>([]);
  const [selectedAnalyticsSemId, setSelectedAnalyticsSemId] = useState<string>('');
  const [lockedSemesters, setLockedSemesters] = useState<string[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sch, logRes] = await Promise.all([
        apiJson<SchoolCurrentResponse>('/schools/current'),
        apiJson<{ items: AuditLogRecord[] }>(
          `/audit-logs?limit=50${actionFilter !== 'ALL' ? `&action=${actionFilter}` : ''}`,
        ),
      ]);

      const currentYear =
        sch.academicYears?.find((y) => y.isCurrent) ?? sch.academicYears?.[0] ?? null;
      const semList = currentYear?.semesters ?? [];
      setSemesters(semList);
      setLockedSemesters(
        Array.isArray(sch.settings?.lockedSemesters) ? sch.settings!.lockedSemesters! : [],
      );
      setLogs(logRes?.items ?? []);

      const targetSemId =
        selectedAnalyticsSemId ||
        semList.find((s) => s.isCurrent)?.id ||
        semList[0]?.id ||
        '';
      if (targetSemId && !selectedAnalyticsSemId) {
        setSelectedAnalyticsSemId(targetSemId);
      }

      const ana = await apiJson<AnalyticsResponse>(
        `/grades/analytics${targetSemId ? `?semesterId=${targetSemId}` : ''}`,
      );
      setAnalytics(ana);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [actionFilter, selectedAnalyticsSemId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleLock = async (sem: SemesterItem) => {
    const isCurrentlyLocked = lockedSemesters.includes(sem.id);
    setTogglingId(sem.id);
    setBanner(null);
    try {
      const res = await apiJson<{ lockedSemesters: string[] }>(
        `/grades/semesters/${sem.id}/lock`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            locked: !isCurrentlyLocked,
            note: isCurrentlyLocked
              ? `BGH mở khóa sổ điểm ${sem.name}`
              : `BGH chốt & khóa sổ điểm ${sem.name}`,
          }),
        },
      );
      setLockedSemesters(res.lockedSemesters);
      setBanner({
        type: 'ok',
        text: isCurrentlyLocked
          ? `Đã MỞ KHÓA sổ điểm ${sem.name} trong PostgreSQL & ghi Audit Log!`
          : `Đã KHÓA sổ điểm ${sem.name} trong PostgreSQL (Giáo viên chuyển sang Chỉ đọc)!`,
      });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setTogglingId(null);
    }
  };

  const filteredLogs = logs.filter((l) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return (
      (l.actor?.fullName.toLowerCase().includes(q) ?? false) ||
      l.action.toLowerCase().includes(q) ||
      l.entityName.toLowerCase().includes(q) ||
      JSON.stringify(l.newValue ?? '').toLowerCase().includes(q)
    );
  });

  const summarizeJson = (val: any) => {
    if (!val) return '—';
    if (typeof val === 'string') return val;
    if (val.score !== undefined) return `Điểm: ${val.score}${val.reason ? ` (${val.reason})` : ''}`;
    if (val.locked !== undefined) return val.locked ? 'Đã khóa sổ' : 'Đang mở sổ';
    if (val.title) return val.title;
    if (val.className) return `Lớp ${val.className}`;
    if (val.studentCode) return `${val.studentCode} (${val.fullName || ''})`;
    return JSON.stringify(val).slice(0, 72);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Khóa Sổ Điểm &amp; Nhật Ký Kiểm Toán (Audit Trail)
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Đóng/mở cổng nhập điểm theo học kỳ thật trong PostgreSQL, thống kê học lực trực tiếp từ bảng{' '}
          <code>grade_entries</code> và truy vết bảng <code>audit_logs</code>.
        </p>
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

      {/* 1. Gradebook Lock Controls (Real Semesters from DB) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {semesters.map((sem) => {
          const isLocked = lockedSemesters.includes(sem.id);
          return (
            <div
              key={sem.id}
              className={`p-5 rounded-2xl border shadow-xs flex items-center justify-between gap-4 ${
                isLocked ? 'bg-rose-50/40 border-rose-200' : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    isLocked ? 'bg-rose-100 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                  }`}
                >
                  {isLocked ? <Lock className="w-6 h-6" /> : <Unlock className="w-6 h-6" />}
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">{sem.name}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(sem.startDate).toLocaleDateString('vi-VN')} —{' '}
                    {new Date(sem.endDate).toLocaleDateString('vi-VN')}
                  </div>
                  <div
                    className={`text-[11px] font-bold mt-1 ${
                      isLocked ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    {isLocked ? '● ĐÃ KHÓA SỔ ĐIỂM (Chỉ đọc)' : '● ĐANG MỞ CỔNG NHẬP ĐIỂM'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={togglingId === sem.id}
                onClick={() => toggleLock(sem)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition shrink-0 inline-flex items-center gap-1.5 ${
                  isLocked
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                {togglingId === sem.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isLocked ? 'Mở khóa sổ' : 'Khóa sổ điểm'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* 2. Real School Academic Analytics */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">
              Thống kê Học lực Toàn trường ({analytics?.totals.totalStudents ?? 0} học sinh trong DB)
            </h3>
          </div>

          <select
            value={selectedAnalyticsSemId}
            onChange={(e) => setSelectedAnalyticsSemId(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
          >
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                Thống kê theo: {s.name}
              </option>
            ))}
          </select>
        </div>

        {analytics && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  label: 'Học lực Giỏi',
                  count: analytics.totals.gioi,
                  pct: analytics.rates.gioi,
                  color: 'text-emerald-600',
                  bg: 'bg-emerald-50',
                },
                {
                  label: 'Học lực Khá',
                  count: analytics.totals.kha,
                  pct: analytics.rates.kha,
                  color: 'text-blue-600',
                  bg: 'bg-blue-50',
                },
                {
                  label: 'Trung bình',
                  count: analytics.totals.trungBinh,
                  pct: analytics.rates.trungBinh,
                  color: 'text-amber-600',
                  bg: 'bg-amber-50',
                },
                {
                  label: 'Học lực Yếu',
                  count: analytics.totals.yeu,
                  pct: analytics.rates.yeu,
                  color: 'text-rose-600',
                  bg: 'bg-rose-50',
                },
              ].map((k) => (
                <div key={k.label} className={`p-4 rounded-xl ${k.bg}`}>
                  <div className="text-xs font-semibold text-slate-600">{k.label}</div>
                  <div className={`text-2xl font-extrabold mt-1 ${k.color}`}>
                    {k.pct}%{' '}
                    <span className="text-xs font-semibold text-slate-500">({k.count} HS)</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-1">
              {analytics.byClass.map((cls) => {
                const denom = Math.max(cls.totalStudents, 1);
                return (
                  <div key={cls.classId} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>
                        Lớp {cls.className} ({cls.totalStudents} HS)
                      </span>
                      <span className="text-slate-500">
                        Giỏi: {cls.gioi} · Khá: {cls.kha} · TB: {cls.trungBinh} · Yếu: {cls.yeu} ·
                        Chưa có điểm: {cls.ungraded}
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100">
                      <div
                        style={{ width: `${(cls.gioi / denom) * 100}%` }}
                        className="bg-emerald-500"
                      />
                      <div
                        style={{ width: `${(cls.kha / denom) * 100}%` }}
                        className="bg-blue-500"
                      />
                      <div
                        style={{ width: `${(cls.trungBinh / denom) * 100}%` }}
                        className="bg-amber-400"
                      />
                      <div
                        style={{ width: `${(cls.yeu / denom) * 100}%` }}
                        className="bg-rose-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* 3. Audit Logs Table from PostgreSQL */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <h3 className="font-bold text-slate-900 text-base">
              Nhật Ký Kiểm Toán Toàn Trường ({filteredLogs.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { k: 'ALL', l: 'Tất cả' },
              { k: 'UPDATE_GRADE', l: 'Sửa điểm' },
              { k: 'LOCK_GRADEBOOK', l: 'Khóa sổ' },
              { k: 'UNLOCK_GRADEBOOK', l: 'Mở sổ' },
              { k: 'EXPORT_STUDENTS', l: 'Xuất Excel' },
              { k: 'APPROVE_LEAVE', l: 'Duyệt nghỉ' },
              { k: 'SEND_NOTIFICATION', l: 'Thông báo' },
            ].map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setActionFilter(f.k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  actionFilter === f.k
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.l}
              </button>
            ))}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm người thực hiện, nội dung..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang truy xuất nhật ký kiểm toán từ PostgreSQL...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            Chưa có bản ghi kiểm toán nào khớp với bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Người thực hiện</th>
                  <th className="py-3 px-4">Hành động</th>
                  <th className="py-3 px-4">Thực thể</th>
                  <th className="py-3 px-4">Giá trị cũ → Mới</th>
                  <th className="py-3 px-4">Địa chỉ IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => {
                  const badge = ACTION_BADGE[log.action] || {
                    label: log.action,
                    cls: 'bg-slate-100 text-slate-700',
                  };
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-bold text-slate-900">
                          {log.actor?.fullName || 'Hệ thống'}
                        </div>
                        <div className="text-[11px] text-slate-400">{log.actor?.phone || ''}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-800">
                        {log.entityName}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono">
                        <span className="text-slate-400">{summarizeJson(log.oldValue)}</span>
                        <span className="mx-1.5 text-slate-400">→</span>
                        <span className="font-bold text-blue-700">
                          {summarizeJson(log.newValue)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-500">
                        {log.ipAddress || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
