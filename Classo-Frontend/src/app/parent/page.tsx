'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  MessageSquare,
} from 'lucide-react';
import { DemoNotification, loadDemoNotifications } from '@/lib/demo-sync';

type AttendanceStatus = 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE';

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; headline: string; boxClass: string; textClass: string; subClass: string }
> = {
  PRESENT: {
    label: 'Có mặt',
    headline: '✓ Con đã đến trường đúng giờ',
    boxClass: 'bg-emerald-50 border-emerald-200',
    textClass: 'text-emerald-800',
    subClass: 'text-emerald-700',
  },
  EXCUSED_ABSENCE: {
    label: 'Vắng có phép',
    headline: 'ℹ Con nghỉ học có phép hôm nay',
    boxClass: 'bg-amber-50 border-amber-200',
    textClass: 'text-amber-800',
    subClass: 'text-amber-700',
  },
  UNEXCUSED_ABSENCE: {
    label: 'Vắng không phép',
    headline: '⚠ Cảnh báo: Con vắng mặt chưa có phép',
    boxClass: 'bg-rose-50 border-rose-200',
    textClass: 'text-rose-800',
    subClass: 'text-rose-700',
  },
  LATE: {
    label: 'Đi muộn',
    headline: '⏱ Con đến lớp muộn giờ vào học',
    boxClass: 'bg-indigo-50 border-indigo-200',
    textClass: 'text-indigo-800',
    subClass: 'text-indigo-700',
  },
};

export default function ParentPortalPage() {
  const [todayStatus, setTodayStatus] = useState<AttendanceStatus>('PRESENT');
  const [todayReason, setTodayReason] = useState<string>('');
  const [recordedTime, setRecordedTime] = useState<string>('07:12');
  const [notifications, setNotifications] = useState<DemoNotification[]>([]);

  useEffect(() => {
    const refreshNotifs = () => setNotifications(loadDemoNotifications());
    refreshNotifs();
    window.addEventListener('classo:notifications-updated', refreshNotifs);

    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('classo_demo_attendance_sync');
      if (raw) {
        const parsed = JSON.parse(raw);
        const child = parsed.students?.find((s: any) => s.studentCode === 'HS2026-001');
        if (child) {
          setTodayStatus(child.status);
          setTodayReason(child.reason || '');
          if (parsed.updatedAt) setRecordedTime(parsed.updatedAt);
        }
      }
    } catch {
      // ignore invalid cache
    }
    return () => window.removeEventListener('classo:notifications-updated', refreshNotifs);
  }, []);

  const unreadNotifCount = notifications.filter((n) => !n.readByParent).length;

  const meta = STATUS_META[todayStatus];

  const recentHistory: Array<{ date: string; status: AttendanceStatus; note: string }> = [
    { date: 'Hôm nay', status: todayStatus, note: todayReason || 'GVCN Nguyễn Văn A ghi nhận' },
    { date: '01/12/2026', status: 'PRESENT', note: 'Đủ tiết cả ngày' },
    { date: '30/11/2026', status: 'PRESENT', note: 'Đủ tiết cả ngày' },
    { date: '29/11/2026', status: 'LATE', note: 'Muộn 5 phút đầu giờ' },
    { date: '28/11/2026', status: 'PRESENT', note: 'Đủ tiết cả ngày' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Top Dark Navy Mobile-First Banner */}
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-bold tracking-wider text-blue-400 uppercase">
                CLASSO PHỤ HUYNH
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                href="/chat"
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white transition"
              >
                Nhắn GVCN
              </Link>
              <Link
                href="/student"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300 transition"
              >
                Học Sinh
              </Link>
              <Link
                href="/teacher/attendance"
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 transition"
              >
                Giáo Viên
              </Link>
              <Link
                href="/admin/classes"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                BGH
              </Link>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold">Xin chào, Bác Trần Văn B</h1>
            <div className="mt-3 p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
              <div className="text-sm font-semibold">Con: Trần Văn C · Lớp 10A1</div>
              <span className="text-xs text-slate-400">THPT Chu Văn An</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-6">
        {/* Today Attendance Widget */}
        <div className={`p-5 rounded-2xl border shadow-xs ${meta.boxClass}`}>
          <div className={`text-xs font-bold uppercase tracking-wider ${meta.textClass}`}>
            ĐIỂM DANH HÔM NAY · CẬP NHẬT REALTIME
          </div>
          <div className={`text-xl font-bold mt-1 ${meta.textClass}`}>{meta.headline}</div>
          <div className={`text-sm mt-1 ${meta.subClass}`}>
            Ghi nhận lúc {recordedTime} bởi GVCN Nguyễn Văn A
            {todayReason ? ` · Ghi chú: "${todayReason}"` : ''}
          </div>
        </div>

        {/* Quick Actions Grid */}
        <div>
          <h2 className="text-sm font-bold text-slate-900 mb-3">Tiện ích nhanh</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Link
              href="/parent/leave-requests"
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-amber-300 transition block"
            >
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-bold">
                <FileText className="w-3.5 h-3.5" />
                Xin nghỉ học
              </span>
              <div className="text-xs text-slate-500 mt-2">Gửi đơn online →</div>
            </Link>
            <Link
              href="/parent/grades"
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-300 transition block"
            >
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                Bảng điểm
              </span>
              <div className="text-xs text-slate-500 mt-2">ĐTB Kỳ 1: 8.8 →</div>
            </Link>
            <Link
              href="/student"
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-indigo-300 transition block"
            >
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                <Calendar className="w-3.5 h-3.5" />
                Thời khóa biểu
              </span>
              <div className="text-xs text-slate-500 mt-2">5 tiết hôm nay →</div>
            </Link>
            <Link
              href="/feed"
              className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-300 transition block"
            >
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                <MessageSquare className="w-3.5 h-3.5" />
                Bảng tin trường
              </span>
              <div className="text-xs text-slate-500 mt-2">Sự kiện &amp; CLB →</div>
            </Link>
          </div>
        </div>

        {/* Attendance History */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Lịch sử chuyên cần gần đây</h2>
            <span className="text-xs font-semibold text-emerald-600">Tỷ lệ đi học: 98.5%</span>
          </div>
          <div className="divide-y divide-slate-100">
            {recentHistory.map((item, idx) => (
              <div key={idx} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">{item.date}</div>
                  <div className="text-xs text-slate-500">{item.note}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                    item.status === 'PRESENT'
                      ? 'bg-emerald-50 text-emerald-700'
                      : item.status === 'EXCUSED_ABSENCE'
                      ? 'bg-amber-50 text-amber-700'
                      : item.status === 'UNEXCUSED_ABSENCE'
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  {item.status === 'PRESENT' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : item.status === 'LATE' ? (
                    <Clock className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {STATUS_META[item.status].label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Notification Feed */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="w-4 h-4 text-blue-600" />
              <span>Thông báo từ Nhà trường &amp; GVCN</span>
              {unreadNotifCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[11px] font-bold">
                  {unreadNotifCount} mới
                </span>
              )}
            </div>
            <Link
              href="/parent/notifications"
              className="text-xs font-bold text-blue-600 hover:text-blue-700"
            >
              Xem hộp thư →
            </Link>
          </div>
          <div className="space-y-2.5">
            {notifications.slice(0, 2).map((n) => (
              <Link
                key={n.id}
                href="/parent/notifications"
                className={`block p-3.5 rounded-xl border transition ${
                  n.readByParent
                    ? 'bg-slate-50 border-slate-200/70 hover:border-slate-300'
                    : 'bg-blue-50/70 border-blue-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-blue-600">
                    {n.priority === 'URGENT' ? 'KHẨN CẤP · ' : ''}
                    {n.senderName}
                  </span>
                  <span className="text-[11px] text-slate-400">{n.createdAt}</span>
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-0.5">{n.title}</div>
                <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.content}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
