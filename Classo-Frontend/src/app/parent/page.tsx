'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  GraduationCap,
  Loader2,
  LogOut,
  MessageSquare,
} from 'lucide-react';
import {
  apiJson,
  clearStoredSession,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  switchSeededRoleSession,
} from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';
import { ClassoAiAssistant } from '@/components/rag/ClassoAiAssistant';
import { ParentClassroomCameraCard } from '@/components/cameras/ParentClassroomCameraCard';

type AttendanceStatus = 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE';

interface ChildAttendance {
  studentId: string;
  studentCode: string;
  fullName: string;
  relationship: string;
  className: string;
  homeroomTeacher: { fullName: string; phone: string } | null;
  today: {
    date: string;
    status: AttendanceStatus;
    statusLabel: string;
    reason: string | null;
    recordedBy: string;
    recordedAt: string;
  } | null;
  history: Array<{
    id: string;
    date: string;
    status: AttendanceStatus;
    statusLabel: string;
    reason: string | null;
    recordedBy: string;
  }>;
}

interface ChildGrades {
  studentId: string;
  subjects: Array<{ average: number | null }>;
}

interface InboxItem {
  id: string;
  title: string;
  content: string;
  priority: 'NORMAL' | 'URGENT';
  senderName: string;
  isRead: boolean;
  createdAt: string;
}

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
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [childrenAtt, setChildrenAtt] = useState<ChildAttendance[]>([]);
  const [selectedChildIdx, setSelectedChildIdx] = useState(0);
  const [childGpa, setChildGpa] = useState<string>('—');
  const [todayPeriodsCount, setTodayPeriodsCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<InboxItem[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPortal = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent');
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
      setProfile(me);

      const [attList, gradesList, tkbRes, inboxRes] = await Promise.all([
        apiJson<ChildAttendance[]>('/attendance/my-children'),
        apiJson<ChildGrades[]>('/grades/my-children'),
        apiJson<{ slots: Array<{ dayOfWeek: number }> }>('/timetable/my-schedule'),
        apiJson<{ items: InboxItem[]; unreadCount: number }>('/notifications/inbox?limit=10'),
      ]);

      setChildrenAtt(attList);
      setNotifications(inboxRes?.items ?? []);
      setUnreadNotifCount(inboxRes?.unreadCount ?? 0);

      const jsDay = new Date().getDay(); // 0=Sun, 1=Mon..6=Sat
      const vnDay = jsDay === 0 ? 8 : jsDay + 1;
      const slots = tkbRes?.slots ?? [];
      const todayCount = slots.filter((s) => s.dayOfWeek === vnDay).length;
      setTodayPeriodsCount(todayCount || slots.length);

      const targetChild = gradesList[selectedChildIdx] ?? gradesList[0];
      if (targetChild) {
        const avgs = targetChild.subjects
          .map((s) => s.average)
          .filter((v): v is number => v !== null);
        if (avgs.length > 0) {
          setChildGpa((avgs.reduce((a, b) => a + b, 0) / avgs.length).toFixed(1));
        } else {
          setChildGpa('—');
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router, selectedChildIdx]);

  useEffect(() => {
    void loadPortal();
    const socket = connectRealtimeSocket();
    socket?.on('attendance:alert', loadPortal);
    socket?.on('leave:reviewed', loadPortal);
    socket?.on('notification:new', loadPortal);
    return () => {
      socket?.disconnect();
    };
  }, [loadPortal]);

  const activeChild = childrenAtt[selectedChildIdx] ?? childrenAtt[0] ?? null;

  const attendanceRate = useMemo(() => {
    if (!activeChild || activeChild.history.length === 0) return null;
    const presentCount = activeChild.history.filter(
      (h) => h.status === 'PRESENT' || h.status === 'LATE',
    ).length;
    return Math.round((presentCount / activeChild.history.length) * 1000) / 10;
  }, [activeChild]);

  const handleSwitchPortal = async (role: 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT') => {
    try {
      const path = await switchSeededRoleSession(role);
      router.push(path);
    } catch {
      router.push('/login');
    }
  };

  const handleLogout = () => {
    clearStoredSession();
    router.push('/login');
  };

  const todayRecord = activeChild?.today;
  const meta = todayRecord ? STATUS_META[todayRecord.status] : null;

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Top Dark Navy Mobile-First Banner */}
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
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
              <button
                type="button"
                onClick={() => handleSwitchPortal('STUDENT')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300 transition"
              >
                Học Sinh
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPortal('TEACHER')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 transition"
              >
                Giáo Viên
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPortal('SCHOOL_ADMIN')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
              >
                BGH
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Đăng xuất"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              Xin chào, {profile?.fullName || 'Quý Phụ huynh'}
            </h1>
            {activeChild ? (
              <div className="mt-3 p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold">
                  Con: {activeChild.fullName} ({activeChild.studentCode}) · Lớp{' '}
                  {activeChild.className}
                </div>
                <div className="flex items-center gap-2">
                  {childrenAtt.length > 1 && (
                    <select
                      value={selectedChildIdx}
                      onChange={(e) => setSelectedChildIdx(Number(e.target.value))}
                      className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                    >
                      {childrenAtt.map((c, i) => (
                        <option key={c.studentId} value={i}>
                          {c.fullName} ({c.className})
                        </option>
                      ))}
                    </select>
                  )}
                  <span className="text-xs text-slate-400">
                    {profile?.currentSchool?.name || ''}
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-6">
        {loading ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang đồng bộ dữ liệu của con từ PostgreSQL...</span>
          </div>
        ) : error ? (
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <>
            {/* Today Attendance Widget (Real DB Data) */}
            {todayRecord && meta ? (
              <div className={`p-5 rounded-2xl border shadow-xs ${meta.boxClass}`}>
                <div className={`text-xs font-bold uppercase tracking-wider ${meta.textClass}`}>
                  ĐIỂM DANH HÔM NAY ({todayRecord.date}) · TỪ CƠ SỞ DỮ LIỆU
                </div>
                <div className={`text-xl font-bold mt-1 ${meta.textClass}`}>{meta.headline}</div>
                <div className={`text-sm mt-1 ${meta.subClass}`}>
                  Ghi nhận lúc{' '}
                  {new Date(todayRecord.recordedAt).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  bởi {todayRecord.recordedBy}
                  {todayRecord.reason ? ` · Ghi chú: "${todayRecord.reason}"` : ''}
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  ĐIỂM DANH HÔM NAY
                </div>
                <div className="text-base font-bold text-slate-800 mt-1">
                  Hôm nay giáo viên lớp {activeChild?.className || ''} chưa ghi nhận điểm danh
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Ngay khi giáo viên lưu điểm danh, trạng thái của con sẽ hiển thị tức thời tại đây.
                </div>
              </div>
            )}

            {/* Quick Actions Grid */}
            <ClassoAiAssistant role="PARENT" inlineCard />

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
                  <div className="text-xs text-slate-500 mt-2">ĐTB hiện tại: {childGpa} →</div>
                </Link>
                <Link
                  href="/chat"
                  className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-indigo-300 transition block"
                >
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">
                    <Calendar className="w-3.5 h-3.5" />
                    Lịch &amp; Chat Lớp
                  </span>
                  <div className="text-xs text-slate-500 mt-2">
                    {todayPeriodsCount} tiết đã xếp →
                  </div>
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

            {/* Real Attendance History */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Lịch sử chuyên cần từ CSDL</h2>
                <span className="text-xs font-semibold text-emerald-600">
                  {attendanceRate !== null ? `Tỷ lệ chuyên cần: ${attendanceRate}%` : 'Chưa có bản ghi'}
                </span>
              </div>
              {!activeChild || activeChild.history.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Chưa có lịch sử điểm danh nào được lưu trong CSDL cho học sinh này.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {activeChild.history.map((item) => (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{item.date}</div>
                        <div className="text-xs text-slate-500">
                          {item.reason || `Ghi nhận bởi ${item.recordedBy}`}
                        </div>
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
                        {item.statusLabel || STATUS_META[item.status].label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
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
              {notifications.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  Chưa có thông báo mới.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notifications.slice(0, 3).map((n) => (
                    <Link
                      key={n.id}
                      href="/parent/notifications"
                      className={`block p-3.5 rounded-xl border transition ${
                        n.isRead
                          ? 'bg-slate-50 border-slate-200/70 hover:border-slate-300'
                          : 'bg-blue-50/70 border-blue-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-blue-600">
                          {n.priority === 'URGENT' ? 'KHẨN CẤP · ' : ''}
                          {n.senderName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(n.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">{n.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.content}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            {/* Camera Lớp học của con (BGH mở theo khung giờ NĐ 13/2023) */}
            <ParentClassroomCameraCard activeClassName={activeChild?.className} />
          </>
        )}
      </div>
      <ClassoAiAssistant role="PARENT" />
    </div>
  );
}
