'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Loader2,
  RefreshCw,
  School,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface DashboardData {
  school: {
    id: string;
    code: string;
    name: string;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
  } | null;
  currentYear: {
    id: string;
    name: string;
    semesters: Array<{ id: string; name: string; isCurrent: boolean }>;
  } | null;
  kpis: {
    totalClasses: number;
    unassignedClasses: number;
    totalTeachers: number;
    totalStudents: number;
    totalSubjects: number;
    pendingLeaves: number;
    recordedTodayCount: number;
    presentToday: number;
    absentToday: number;
    attendanceRate: number | null;
  };
  recentAuditLogs: Array<{
    id: string;
    action: string;
    entityName: string;
    actorName: string;
    createdAt: string;
    ipAddress?: string | null;
  }>;
}

interface AnalyticsData {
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
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dash = await apiJson<DashboardData>('/schools/dashboard');
      setData(dash);
      const activeSem =
        dash.currentYear?.semesters?.find((s) => s.isCurrent)?.id ??
        dash.currentYear?.semesters?.[0]?.id;
      const ana = await apiJson<AnalyticsData>(
        `/grades/analytics${activeSem ? `?semesterId=${activeSem}` : ''}`,
      );
      setAnalytics(ana);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    window.addEventListener('classo:semester-changed', loadDashboard);
    return () => window.removeEventListener('classo:semester-changed', loadDashboard);
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
        <span className="text-sm font-medium">Đang tải số liệu tổng quan từ PostgreSQL...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3 max-w-2xl">
        <div className="flex items-center gap-2 font-bold text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600" />
          <span>Không thể tải Dashboard từ Database</span>
        </div>
        <p className="text-xs leading-relaxed">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Thử lại
        </button>
      </div>
    );
  }

  const { kpis } = data;
  const activeSemesterName =
    data.currentYear?.semesters?.find((s) => s.isCurrent)?.name ?? 'Học kỳ hiện tại';

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Tổng Quan Điều Hành — {data.school?.name}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Số liệu thống kê trực tiếp từ PostgreSQL · Niên khóa {data.currentYear?.name || '—'} ·{' '}
            {activeSemesterName}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-xs transition w-fit"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới số liệu</span>
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/admin/classes"
          className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-xs transition flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <School className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Tổng số lớp học</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{kpis.totalClasses} lớp</div>
            <div className="text-[11px] text-amber-600 font-medium">
              {kpis.unassignedClasses} lớp chưa có GVCN
            </div>
          </div>
        </Link>

        <Link
          href="/admin/teachers"
          className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-300 shadow-xs transition flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Đội ngũ Giáo viên</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {kpis.totalTeachers} GV
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              {kpis.totalSubjects} môn học trong trường
            </div>
          </div>
        </Link>

        <Link
          href="/admin/students"
          className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-emerald-300 shadow-xs transition flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Hồ sơ Học sinh</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {kpis.totalStudents} HS
            </div>
            <div className="text-[11px] text-emerald-600 font-medium">
              Bảo mật Nghị định 13/2023
            </div>
          </div>
        </Link>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase">Chuyên cần hôm nay</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {kpis.attendanceRate !== null ? `${kpis.attendanceRate}%` : 'Chưa điểm danh'}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Có mặt: {kpis.presentToday} · Vắng: {kpis.absentToday} · Đơn chờ duyệt:{' '}
              {kpis.pendingLeaves}
            </div>
          </div>
        </div>
      </div>

      {/* Analytics + Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">
                Phân bổ Học lực Toàn trường ({activeSemesterName})
              </h3>
            </div>
            <Link href="/admin/audit" className="text-xs font-bold text-blue-600 hover:underline">
              Chi tiết theo lớp →
            </Link>
          </div>

          {analytics ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-4 rounded-xl bg-emerald-50">
                <div className="text-xs font-semibold text-slate-600">Giỏi</div>
                <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                  {analytics.rates.gioi}%
                </div>
                <div className="text-[11px] text-slate-500">{analytics.totals.gioi} học sinh</div>
              </div>
              <div className="p-4 rounded-xl bg-blue-50">
                <div className="text-xs font-semibold text-slate-600">Khá</div>
                <div className="text-2xl font-extrabold text-blue-600 mt-1">
                  {analytics.rates.kha}%
                </div>
                <div className="text-[11px] text-slate-500">{analytics.totals.kha} học sinh</div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50">
                <div className="text-xs font-semibold text-slate-600">Trung bình</div>
                <div className="text-2xl font-extrabold text-amber-600 mt-1">
                  {analytics.rates.trungBinh}%
                </div>
                <div className="text-[11px] text-slate-500">
                  {analytics.totals.trungBinh} học sinh
                </div>
              </div>
              <div className="p-4 rounded-xl bg-rose-50">
                <div className="text-xs font-semibold text-slate-600">Yếu</div>
                <div className="text-2xl font-extrabold text-rose-600 mt-1">
                  {analytics.rates.yeu}%
                </div>
                <div className="text-[11px] text-slate-500">{analytics.totals.yeu} học sinh</div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Chưa có dữ liệu điểm học kỳ này.</p>
          )}

          {/* Quick Management Shortcuts */}
          <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <Link
              href="/admin/timetable"
              className="p-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 transition flex items-center gap-2 text-xs font-semibold text-slate-700"
            >
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Xếp Thời khóa biểu</span>
            </Link>
            <Link
              href="/admin/students/import"
              className="p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 transition flex items-center gap-2 text-xs font-semibold text-slate-700"
            >
              <ClipboardList className="w-4 h-4 text-emerald-600" />
              <span>Import Excel Học sinh</span>
            </Link>
            <Link
              href="/admin/settings"
              className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition flex items-center gap-2 text-xs font-semibold text-slate-700"
            >
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              <span>Cài đặt Trường &amp; Môn</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <h3 className="font-bold text-slate-900 text-base">Nhật ký Kiểm toán Gần đây</h3>
            </div>
            <Link href="/admin/audit" className="text-xs font-bold text-blue-600 hover:underline">
              Xem tất cả →
            </Link>
          </div>

          {data.recentAuditLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Chưa có bản ghi kiểm toán nào trong CSDL.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentAuditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 truncate">
                      {log.action} · {log.entityName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      Bởi {log.actorName} {log.ipAddress ? `(${log.ipAddress})` : ''}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {new Date(log.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
