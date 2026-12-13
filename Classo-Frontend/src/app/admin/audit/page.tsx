'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  Lock,
  Search,
  ShieldAlert,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import {
  appendDemoAuditLog,
  DemoAuditLog,
  loadDemoAuditLogs,
  loadLockedSemesters,
  saveLockedSemesters,
} from '@/lib/demo-sync';

const CLASS_ANALYTICS = [
  { className: '10A1', total: 35, gioi: 18, kha: 12, tb: 4, yeu: 1 },
  { className: '10A2', total: 32, gioi: 13, kha: 13, tb: 5, yeu: 1 },
  { className: '10A3', total: 31, gioi: 11, kha: 13, tb: 6, yeu: 1 },
  { className: '11A1', total: 30, gioi: 12, kha: 11, tb: 6, yeu: 1 },
];

const ACTION_BADGE: Record<DemoAuditLog['action'], { label: string; cls: string }> = {
  UPDATE_GRADE: { label: 'Sửa điểm', cls: 'bg-amber-100 text-amber-800' },
  LOCK_GRADEBOOK: { label: 'Khóa sổ điểm', cls: 'bg-rose-100 text-rose-800' },
  UNLOCK_GRADEBOOK: { label: 'Mở khóa sổ', cls: 'bg-emerald-100 text-emerald-800' },
  EXPORT_STUDENTS: { label: 'Xuất Excel', cls: 'bg-blue-100 text-blue-800' },
  APPROVE_LEAVE: { label: 'Duyệt đơn nghỉ', cls: 'bg-indigo-100 text-indigo-800' },
  REJECT_LEAVE: { label: 'Từ chối đơn', cls: 'bg-slate-200 text-slate-700' },
  SEND_NOTIFICATION: { label: 'Phát thông báo', cls: 'bg-violet-100 text-violet-800' },
};

export default function AdminAuditPage() {
  const [lockedSemesters, setLockedSemesters] = useState<string[]>([]);
  const [logs, setLogs] = useState<DemoAuditLog[]>([]);
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    setLockedSemesters(loadLockedSemesters());
    setLogs(loadDemoAuditLogs());
  }, []);

  const toggleLock = (semId: 'HK1' | 'HK2', semLabel: string) => {
    const isCurrentlyLocked = lockedSemesters.includes(semId);
    const nextLocked = isCurrentlyLocked
      ? lockedSemesters.filter((s) => s !== semId)
      : [...lockedSemesters, semId];

    setLockedSemesters(nextLocked);
    saveLockedSemesters(nextLocked);

    const updatedLogs = appendDemoAuditLog({
      action: isCurrentlyLocked ? 'UNLOCK_GRADEBOOK' : 'LOCK_GRADEBOOK',
      actorName: 'Thầy Lê Hoàng Nam',
      actorRole: 'Hiệu trưởng / BGH',
      entity: `Cổng nhập điểm ${semLabel}`,
      oldSummary: isCurrentlyLocked ? 'Đã khóa' : 'Đang mở',
      newSummary: isCurrentlyLocked ? 'Đang mở' : 'Đã khóa',
      reason: isCurrentlyLocked
        ? 'Mở bổ sung theo đề nghị tổ bộ môn'
        : 'Chốt sổ điểm định kỳ toàn trường',
    });
    if (updatedLogs) setLogs(updatedLogs);

    setBanner(
      isCurrentlyLocked
        ? `Đã MỞ KHÓA sổ điểm ${semLabel}. Giáo viên có thể tiếp tục nhập/chỉnh sửa điểm.`
        : `Đã KHÓA sổ điểm ${semLabel}. Giáo viên sẽ chỉ được xem (Read-only) tại /teacher/grades.`,
    );
  };

  const filteredLogs = logs.filter((l) => {
    const matchAction = actionFilter === 'ALL' || l.action === actionFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      l.actorName.toLowerCase().includes(q) ||
      l.entity.toLowerCase().includes(q) ||
      l.reason.toLowerCase().includes(q);
    return matchAction && matchSearch;
  });

  const totalStudents = CLASS_ANALYTICS.reduce((a, c) => a + c.total, 0);
  const totalGioi = CLASS_ANALYTICS.reduce((a, c) => a + c.gioi, 0);
  const totalKha = CLASS_ANALYTICS.reduce((a, c) => a + c.kha, 0);
  const totalTB = CLASS_ANALYTICS.reduce((a, c) => a + c.tb, 0);
  const totalYeu = CLASS_ANALYTICS.reduce((a, c) => a + c.yeu, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Khóa Sổ Điểm &amp; Nhật Ký Kiểm Toán (Audit Trail)
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Kiểm soát đóng/mở cổng nhập điểm theo học kỳ, thống kê học lực toàn trường và truy vết minh bạch mọi thay đổi nhạy cảm.
          </p>
        </div>

        <Link
          href="/teacher/grades"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition"
        >
          <span>Kiểm tra Sổ điểm Giáo viên →</span>
        </Link>
      </div>

      {banner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-medium">{banner}</span>
        </div>
      )}

      {/* 1. Gradebook Lock Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { id: 'HK1' as const, label: 'Học kỳ 1 (2026 - 2027)', range: '05/09/2026 — 15/01/2027' },
          { id: 'HK2' as const, label: 'Học kỳ 2 (2026 - 2027)', range: '18/01/2027 — 31/05/2027' },
        ].map((sem) => {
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
                  <div className="font-bold text-slate-900 text-sm">{sem.label}</div>
                  <div className="text-xs text-slate-500">{sem.range}</div>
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
                onClick={() => toggleLock(sem.id, sem.label)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold transition shrink-0 ${
                  isLocked
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                {isLocked ? 'Mở khóa sổ' : 'Khóa sổ điểm'}
              </button>
            </div>
          );
        })}
      </div>

      {/* 2. School Academic Analytics */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">
              Thống kê Học lực Toàn trường ({totalStudents} học sinh)
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">Học kỳ 1 · 2026-2027</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Học lực Giỏi', count: totalGioi, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Học lực Khá', count: totalKha, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Trung bình', count: totalTB, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Học lực Yếu', count: totalYeu, color: 'text-rose-600', bg: 'bg-rose-50' },
          ].map((k) => {
            const pct = Math.round((k.count / totalStudents) * 1000) / 10;
            return (
              <div key={k.label} className={`p-4 rounded-xl ${k.bg}`}>
                <div className="text-xs font-semibold text-slate-600">{k.label}</div>
                <div className={`text-2xl font-extrabold mt-1 ${k.color}`}>
                  {pct}%{' '}
                  <span className="text-xs font-semibold text-slate-500">({k.count} HS)</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-3 pt-1">
          {CLASS_ANALYTICS.map((cls) => (
            <div key={cls.className} className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-slate-700">
                <span>
                  Lớp {cls.className} ({cls.total} HS)
                </span>
                <span className="text-slate-500">
                  Giỏi: {cls.gioi} · Khá: {cls.kha} · TB: {cls.tb} · Yếu: {cls.yeu}
                </span>
              </div>
              <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100">
                <div style={{ width: `${(cls.gioi / cls.total) * 100}%` }} className="bg-emerald-500" />
                <div style={{ width: `${(cls.kha / cls.total) * 100}%` }} className="bg-blue-500" />
                <div style={{ width: `${(cls.tb / cls.total) * 100}%` }} className="bg-amber-400" />
                <div style={{ width: `${(cls.yeu / cls.total) * 100}%` }} className="bg-rose-500" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Audit Logs Table */}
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
              { k: 'EXPORT_STUDENTS', l: 'Xuất Excel' },
              { k: 'APPROVE_LEAVE', l: 'Duyệt nghỉ' },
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
                placeholder="Tìm người thực hiện, lý do..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Thời gian</th>
                <th className="py-3 px-4">Người thực hiện</th>
                <th className="py-3 px-4">Hành động</th>
                <th className="py-3 px-4">Đối tượng</th>
                <th className="py-3 px-4">Thay đổi (Cũ → Mới)</th>
                <th className="py-3 px-4">Lý do &amp; IP</th>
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
                      {log.createdAt}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-bold text-slate-900">{log.actorName}</div>
                      <div className="text-[11px] text-slate-400">{log.actorRole}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-800">{log.entity}</td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      <span className="text-slate-400">{log.oldSummary}</span>
                      <span className="mx-1.5 text-slate-400">→</span>
                      <span className="font-bold text-blue-700">{log.newSummary}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs text-slate-700">{log.reason}</div>
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        IP: {log.ipAddress}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
