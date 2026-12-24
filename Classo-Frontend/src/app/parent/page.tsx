'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileSignature,
  FileText,
  GraduationCap,
  Loader2,
  LogOut,
  MessageSquare,
  Pill,
  Sparkles,
  Utensils,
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

interface ParentTodayData {
  date: string;
  children: Array<{
    studentId: string;
    studentCode: string;
    fullName: string;
    relationship: string;
    classId: string | null;
    className: string;
    homeroomTeacher: { userId: string; fullName: string; phone: string } | null;
  }>;
  activeChild: {
    studentId: string;
    studentCode: string;
    fullName: string;
    relationship: string;
    classId: string | null;
    className: string;
    homeroomTeacher: { userId: string; fullName: string; phone: string } | null;
  } | null;
  actionItems: Array<{
    id: string;
    type: 'ATTENDANCE_ALERT' | 'ACK_NOTIFICATION' | 'CONSENT' | 'TUITION' | 'HOMEWORK' | 'MEDICATION';
    severity: 'HIGH' | 'MEDIUM' | 'INFO';
    title: string;
    subtitle: string;
    href: string;
    ctaLabel: string;
    targetId?: string;
  }>;
  attendanceToday: {
    date: string;
    status: AttendanceStatus;
    statusLabel: string;
    reason: string | null;
    recordedBy: string;
    recordedAt: string;
    needsLeaveRequest: boolean;
  } | null;
  dueHomeworks: Array<{
    id: string;
    title: string;
    subjectName: string;
    dueDate: string | null;
    isOverdue: boolean;
    isDueSoon: boolean;
  }>;
  recentGrades: Array<{
    id: string;
    subjectName: string;
    semesterName: string;
    assessmentLabel: string;
    score: number | null;
    comment: string | null;
    updatedAt: string;
  }>;
  pendingInvoices: Array<{
    id: string;
    invoiceCode: string;
    title: string;
    remainingAmount: number;
    dueDate: string;
    status: string;
  }>;
  pendingConsents: Array<{
    id: string;
    title: string;
    category: string;
    deadline: string;
    isOverdue: boolean;
  }>;
  pendingAcknowledgements: Array<{
    id: string;
    title: string;
    senderName: string;
    priority: string;
    createdAt: string;
  }>;
  activeMedications: Array<{
    id: string;
    medicineName: string;
    dosage: string;
    status: string;
    startDate: string;
    endDate: string;
    givenTodayCount: number;
    scheduleCount: number;
  }>;
  recentHomeroomMessages: Array<{
    id: string;
    roomKey: string;
    senderName: string;
    text: string;
    createdAt: string;
  }>;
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
    headline: '⚠ Cảnh báo: Con vắng mặt chưa có đơn xin phép',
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
  const [todayData, setTodayData] = useState<ParentTodayData | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [ackingId, setAckingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadPortal = useCallback(
    async (studentIdOverride?: string) => {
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

        const targetId = studentIdOverride ?? selectedStudentId;
        const qs = targetId ? `?studentId=${encodeURIComponent(targetId)}` : '';
        const res = await apiJson<ParentTodayData>(`/parent/today${qs}`);
        setTodayData(res);
        if (!targetId && res.activeChild) {
          setSelectedStudentId(res.activeChild.studentId);
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [router, selectedStudentId],
  );

  useEffect(() => {
    void loadPortal();
  }, [loadPortal]);

  useEffect(() => {
    const socket = connectRealtimeSocket();
    if (!socket) return;
    const refresh = () => void loadPortal();
    socket.on('attendance:alert', refresh);
    socket.on('leave:reviewed', refresh);
    socket.on('notification:new', refresh);
    socket.on('consent:new', refresh);
    socket.on('tuition:paid', refresh);
    socket.on('medication:reviewed', refresh);
    socket.on('medication:administered', refresh);
    socket.on('chat:message', refresh);
    return () => {
      socket.disconnect();
    };
  }, [loadPortal]);

  const handleQuickAcknowledge = async (notificationId: string) => {
    setAckingId(notificationId);
    try {
      await apiJson(`/notifications/${notificationId}/acknowledge`, { method: 'PATCH' });
      await loadPortal();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setAckingId(null);
    }
  };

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

  const activeChild = todayData?.activeChild ?? null;
  const attToday = todayData?.attendanceToday ?? null;
  const todayMeta = attToday ? STATUS_META[attToday.status] : null;
  const actionItems = todayData?.actionItems ?? [];

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Top Hero Header */}
      <div className="bg-slate-900 text-white pt-6 pb-10 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-base leading-tight">
                  Classo · Hôm nay của con
                </div>
                <div className="text-[11px] text-slate-400">
                  {profile?.currentSchool?.name || 'Cổng Phụ Huynh'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSwitchPortal('TEACHER')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300 transition"
              >
                Cổng GV
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPortal('SCHOOL_ADMIN')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-blue-300 transition"
              >
                Cổng BGH
              </button>
              <button
                type="button"
                onClick={() => handleSwitchPortal('STUDENT')}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 transition"
              >
                Cổng HS
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-xs font-semibold text-slate-300 hover:text-rose-200 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Thoát
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-slate-400 text-sm">
                Xin chào,{' '}
                <span className="text-white font-semibold">{profile?.fullName || 'Phụ huynh'}</span>
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-1">
                {activeChild ? activeChild.fullName : 'Đang tải hồ sơ con...'}
              </h1>
              {activeChild && (
                <p className="text-xs text-slate-300 mt-1">
                  Lớp {activeChild.className} · Mã HS: {activeChild.studentCode} · GVCN:{' '}
                  {activeChild.homeroomTeacher?.fullName || 'Chưa phân công'}
                </p>
              )}
            </div>

            {todayData && todayData.children.length > 1 && (
              <div className="flex items-center gap-2 flex-wrap">
                {todayData.children.map((c) => (
                  <button
                    key={c.studentId}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(c.studentId);
                      void loadPortal(c.studentId);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      c.studentId === activeChild?.studentId
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {c.fullName} ({c.className})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-8 -mt-6 space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Quick Navigation Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {[
            { href: '/parent/meals', label: 'Bán trú & Cắt cơm', icon: Utensils, color: 'text-orange-600 bg-orange-50' },
            { href: '/parent/timetable', label: 'TKB & Đồ dùng', icon: Calendar, color: 'text-indigo-600 bg-indigo-50' },
            { href: '/parent/tuition', label: 'Học phí QR', icon: CreditCard, color: 'text-emerald-600 bg-emerald-50', badge: todayData?.pendingInvoices.length },
            { href: '/parent/leave-requests', label: 'Xin nghỉ học', icon: FileText, color: 'text-amber-600 bg-amber-50' },
            { href: '/parent/consents', label: 'Phiếu đồng ý', icon: FileSignature, color: 'text-violet-600 bg-violet-50', badge: todayData?.pendingConsents.length },
            { href: '/parent/medications', label: 'Dặn thuốc', icon: Pill, color: 'text-rose-600 bg-rose-50', badge: todayData?.activeMedications.length },
            { href: '/parent/weekly-digest', label: 'Tóm tắt tuần', icon: CalendarDays, color: 'text-cyan-600 bg-cyan-50' },
            { href: '/parent/grades', label: 'Bảng điểm', icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
            { href: '/parent/notifications', label: 'Thông báo', icon: Bell, color: 'text-sky-600 bg-sky-50', badge: todayData?.pendingAcknowledgements.length },
            { href: '/chat', label: 'Chat GVCN', icon: MessageSquare, color: 'text-teal-600 bg-teal-50' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative bg-white rounded-xl border border-slate-200 p-3 hover:border-blue-300 hover:shadow-sm transition flex flex-col items-center text-center gap-1.5"
              >
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="whitespace-nowrap absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
                    {item.badge}
                  </span>
                )}
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-700 leading-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>

        {loading && !todayData ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto mb-2" />
            Đang tổng hợp bảng tin &quot;Hôm nay của con&quot;...
          </div>
        ) : (
          <>
            {/* 1. VIỆC CẦN LÀM NGAY (ACTION QUEUE) */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-blue-600" />
                  <h2 className="font-bold text-slate-900 text-base">
                    Việc cần bạn xử lý hôm nay ({actionItems.length})
                  </h2>
                </div>
                <Link
                  href="/parent/weekly-digest"
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Xem Tóm tắt tuần
                </Link>
              </div>

              {actionItems.length === 0 ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    Tuyệt vời! Bạn không có việc tồn đọng nào cần xác nhận hôm nay.
                  </span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {actionItems.map((act) => (
                    <div
                      key={act.id}
                      className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        act.severity === 'HIGH'
                          ? 'bg-rose-50/70 border-rose-200'
                          : act.severity === 'MEDIUM'
                            ? 'bg-amber-50/60 border-amber-200'
                            : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          {act.severity === 'HIGH' && (
                            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                          )}
                          <span className="font-semibold text-sm text-slate-900">
                            {act.title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">{act.subtitle}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {act.type === 'ACK_NOTIFICATION' && act.targetId ? (
                          <button
                            type="button"
                            disabled={ackingId === act.targetId}
                            onClick={() => handleQuickAcknowledge(act.targetId!)}
                            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
                          >
                            {ackingId === act.targetId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Đã đọc & Xác nhận
                          </button>
                        ) : (
                          <Link
                            href={act.href}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                              act.severity === 'HIGH'
                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                : 'bg-slate-900 hover:bg-slate-800 text-white'
                            }`}
                          >
                            {act.ctaLabel}
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. ĐIỂM DANH HÔM NAY + LỜI NHẮN GVCN */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Attendance Today */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    Điểm danh hôm nay ({todayData?.date})
                  </h3>
                  <Link
                    href="/parent/leave-requests"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Xin nghỉ học →
                  </Link>
                </div>

                {attToday && todayMeta ? (
                  <div className={`rounded-xl border p-4 ${todayMeta.boxClass}`}>
                    <div className={`font-bold text-base ${todayMeta.textClass}`}>
                      {todayMeta.headline}
                    </div>
                    <p className={`text-xs mt-1 ${todayMeta.subClass}`}>
                      Ghi nhận bởi: {attToday.recordedBy} · Lúc{' '}
                      {new Date(attToday.recordedAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    {attToday.reason && (
                      <p className="text-xs text-slate-700 mt-1.5 italic">
                        Ghi chú: {attToday.reason}
                      </p>
                    )}
                    {attToday.needsLeaveRequest && (
                      <Link
                        href="/parent/leave-requests"
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Gửi đơn xin phép bổ sung ngay
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-600">
                    Giáo viên chưa chốt điểm danh hôm nay. Hệ thống sẽ báo ngay khi có cập nhật.
                  </div>
                )}

                {/* Active medications preview */}
                {todayData && todayData.activeMedications.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Pill className="w-3.5 h-3.5 text-rose-500" />
                        Dặn thuốc đang hiệu lực
                      </span>
                      <Link href="/parent/medications" className="text-xs text-blue-600 hover:underline">
                        Chi tiết
                      </Link>
                    </div>
                    <div className="space-y-1.5">
                      {todayData.activeMedications.map((m) => (
                        <div
                          key={m.id}
                          className="text-xs bg-rose-50/50 border border-rose-100 rounded-lg px-3 py-2 flex items-center justify-between"
                        >
                          <span className="font-medium text-slate-800">
                            {m.medicineName} ({m.dosage})
                          </span>
                          <span className="font-semibold text-rose-700">
                            {m.status === 'PENDING_NURSE'
                              ? 'Chờ Y tế duyệt'
                              : `Đã uống ${m.givenTodayCount}/${m.scheduleCount} cữ hôm nay`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Homeroom Messages */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-teal-600" />
                      Lời nhắn gần đây của GVCN & Lớp
                    </h3>
                    <Link href="/chat" className="text-xs font-semibold text-blue-600 hover:underline">
                      Mở khung Chat →
                    </Link>
                  </div>

                  {todayData && todayData.recentHomeroomMessages.length > 0 ? (
                    <div className="space-y-2.5">
                      {todayData.recentHomeroomMessages.map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5"
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-0.5">
                            <span className="font-semibold text-slate-800">{msg.senderName}</span>
                            <span>
                              {new Date(msg.createdAt).toLocaleString('vi-VN', {
                                hour: '2-digit',
                                minute: '2-digit',
                                day: '2-digit',
                                month: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 line-clamp-2">{msg.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-500">
                      Chưa có lời nhắn mới từ GVCN. Bạn có thể bấm &quot;Mở khung Chat&quot; để trao đổi trực tiếp.
                    </div>
                  )}
                </div>

                {activeChild?.homeroomTeacher && (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>
                      GVCN: <strong className="text-slate-900">{activeChild.homeroomTeacher.fullName}</strong>
                    </span>
                    <span>SĐT: {activeChild.homeroomTeacher.phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. BÀI TẬP SẮP HẾT HẠN + ĐIỂM MỚI + HỌC PHÍ ĐẾN HẠN */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Due Homeworks */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-amber-600" />
                    Bài tập chưa hoàn thành
                  </h3>
                  <span className="inline-flex items-center whitespace-nowrap text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    {todayData?.dueHomeworks.length ?? 0}
                  </span>
                </div>
                {todayData && todayData.dueHomeworks.length > 0 ? (
                  <div className="space-y-2">
                    {todayData.dueHomeworks.map((hw) => (
                      <div
                        key={hw.id}
                        className="rounded-xl border border-slate-200 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-blue-700">{hw.subjectName}</span>
                          {hw.isOverdue ? (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold text-[10px]">
                              Quá hạn
                            </span>
                          ) : hw.isDueSoon ? (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                              Sắp hết hạn
                            </span>
                          ) : null}
                        </div>
                        <div className="font-medium text-slate-800 mt-1">{hw.title}</div>
                        {hw.dueDate && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Hạn: {new Date(hw.dueDate).toLocaleDateString('vi-VN')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Con đã hoàn thành hết bài tập được giao.</p>
                )}
              </div>

              {/* Recent Grades */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    Điểm mới cập nhật
                  </h3>
                  <Link href="/parent/grades" className="text-xs font-semibold text-blue-600 hover:underline">
                    Xem tất cả →
                  </Link>
                </div>
                {todayData && todayData.recentGrades.length > 0 ? (
                  <div className="space-y-2">
                    {todayData.recentGrades.slice(0, 5).map((g) => (
                      <div
                        key={g.id}
                        className="rounded-xl border border-slate-200 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {g.subjectName} · {g.assessmentLabel}
                          </div>
                          {g.comment && (
                            <div className="text-[11px] text-slate-500 truncate">{g.comment}</div>
                          )}
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold shrink-0">
                          {g.score !== null ? g.score.toFixed(1) : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Chưa có đầu điểm mới trong 14 ngày qua.</p>
                )}
              </div>

              {/* Pending Tuition */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-600" />
                    Khoản phí đến hạn
                  </h3>
                  <Link href="/parent/tuition" className="text-xs font-semibold text-blue-600 hover:underline">
                    Chi tiết →
                  </Link>
                </div>
                {todayData && todayData.pendingInvoices.length > 0 ? (
                  <div className="space-y-2">
                    {todayData.pendingInvoices.map((inv) => (
                      <Link
                        key={inv.id}
                        href="/parent/tuition"
                        className="block rounded-xl border border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50 p-3 text-xs transition"
                      >
                        <div className="font-semibold text-slate-900">{inv.title}</div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-emerald-800 font-bold">
                            {inv.remainingAmount.toLocaleString('vi-VN')}đ
                          </span>
                          <span className="text-[11px] text-slate-500">Hạn: {inv.dueDate}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3">
                    Không có khoản học phí nào chưa thanh toán.
                  </p>
                )}
              </div>
            </div>

            {/* 4. Camera lớp học & Trợ lý AI Classo */}
            <ParentClassroomCameraCard />
            <ClassoAiAssistant role="PARENT" />
          </>
        )}
      </div>
    </div>
  );
}
