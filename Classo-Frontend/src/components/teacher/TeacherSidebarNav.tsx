'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  CheckSquare,
  ClipboardEdit,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  Loader2,
  MessageSquare,
  Newspaper,
  Shield,
  FileSignature,
  Pill,
  Backpack,
  Utensils,
} from 'lucide-react';
import { apiJson, getStoredToken, switchSeededRoleSession } from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';

export function TeacherSidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [switchingRole, setSwitchingRole] = useState<string | null>(null);

  const refreshBadges = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const [leaves, inbox] = await Promise.all([
        apiJson<{ pendingCount?: number }>('/leave-requests/inbox?status=PENDING').catch(() => ({
          pendingCount: 0,
        })),
        apiJson<{ unreadCount: number }>('/notifications/inbox?limit=5').catch(() => ({
          unreadCount: 0,
        })),
      ]);
      setPendingCount(leaves?.pendingCount ?? 0);
      setUnreadNotifCount(inbox?.unreadCount ?? 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshBadges();
    window.addEventListener('classo:leaves-updated', refreshBadges);
    window.addEventListener('classo:notifications-updated', refreshBadges);

    const socket = connectRealtimeSocket();
    socket?.on('leave:submitted', refreshBadges);
    socket?.on('notification:new', refreshBadges);

    return () => {
      window.removeEventListener('classo:leaves-updated', refreshBadges);
      window.removeEventListener('classo:notifications-updated', refreshBadges);
      socket?.disconnect();
    };
  }, [refreshBadges]);

  const handleSwitchPortal = async (role: 'SCHOOL_ADMIN' | 'PARENT' | 'STUDENT') => {
    setSwitchingRole(role);
    try {
      const path = await switchSeededRoleSession(role);
      router.push(path);
    } catch {
      router.push('/login');
    } finally {
      setSwitchingRole(null);
    }
  };

  const navClass = (active: boolean) =>
    `flex items-center justify-between px-3 py-2.5 rounded-lg transition text-sm font-medium ${
      active ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800'
    }`;

  return (
    <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
      <Link href="/teacher/attendance" className={navClass(pathname.startsWith('/teacher/attendance'))}>
        <span className="flex items-center gap-3">
          <CheckSquare className="w-4 h-4" />
          <span>Điểm danh 1-chạm</span>
        </span>
      </Link>

      <Link
        href="/teacher/leave-requests"
        className={navClass(pathname.startsWith('/teacher/leave-requests'))}
      >
        <span className="flex items-center gap-3">
          <FileCheck2 className="w-4 h-4" />
          <span>Duyệt đơn xin nghỉ</span>
        </span>
        {pendingCount > 0 && (
          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-bold">
            {pendingCount}
          </span>
        )}
      </Link>

      <Link
        href="/teacher/consents"
        className={navClass(pathname.startsWith('/teacher/consents'))}
      >
        <span className="flex items-center gap-3">
          <FileSignature className="w-4 h-4" />
          <span>Phiếu đồng ý điện tử</span>
        </span>
      </Link>

      <Link
        href="/teacher/medications"
        className={navClass(pathname.startsWith('/teacher/medications'))}
      >
        <span className="flex items-center gap-3">
          <Pill className="w-4 h-4" />
          <span>Y tế &amp; Dặn thuốc</span>
        </span>
      </Link>

      <Link
        href="/teacher/checklist"
        className={navClass(pathname.startsWith('/teacher/checklist'))}
      >
        <span className="flex items-center gap-3">
          <Backpack className="w-4 h-4" />
          <span>Checklist đồ dùng lớp</span>
        </span>
      </Link>

      <Link
        href="/teacher/meals"
        className={navClass(pathname.startsWith('/teacher/meals'))}
      >
        <span className="flex items-center gap-3">
          <Utensils className="w-4 h-4" />
          <span>Bán trú &amp; Dị ứng lớp</span>
        </span>
      </Link>

      <Link href="/teacher/grades" className={navClass(pathname.startsWith('/teacher/grades'))}>
        <span className="flex items-center gap-3">
          <ClipboardEdit className="w-4 h-4" />
          <span>Sổ điểm điện tử</span>
        </span>
      </Link>
      <Link
        href="/teacher/notifications"
        className={navClass(pathname.startsWith('/teacher/notifications'))}
      >
        <span className="flex items-center gap-3">
          <Bell className="w-4 h-4" />
          <span>Thông báo lớp học</span>
        </span>
        {unreadNotifCount > 0 && (
          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-500 text-white text-[11px] font-bold">
            {unreadNotifCount}
          </span>
        )}
      </Link>
      <Link href="/feed" className={navClass(pathname.startsWith('/feed'))}>
        <span className="flex items-center gap-3">
          <Newspaper className="w-4 h-4" />
          <span>Bảng tin trường</span>
        </span>
      </Link>
      <Link href="/chat" className={navClass(pathname.startsWith('/chat'))}>
        <span className="flex items-center gap-3">
          <MessageSquare className="w-4 h-4" />
          <span>Chat Lớp &amp; Phụ huynh</span>
        </span>
      </Link>

      <div className="pt-4 mt-4 border-t border-slate-800 space-y-1">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Chuyển tài khoản DB (JWT thật)
        </div>
        <button
          type="button"
          disabled={switchingRole !== null}
          onClick={() => handleSwitchPortal('SCHOOL_ADMIN')}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-blue-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold text-left"
        >
          {switchingRole === 'SCHOOL_ADMIN' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Shield className="w-4 h-4" />
          )}
          <span>Cổng BGH / Admin</span>
        </button>
        <button
          type="button"
          disabled={switchingRole !== null}
          onClick={() => handleSwitchPortal('PARENT')}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-amber-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold text-left"
        >
          {switchingRole === 'PARENT' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <HeartHandshake className="w-4 h-4" />
          )}
          <span>Cổng Phụ Huynh</span>
        </button>
        <button
          type="button"
          disabled={switchingRole !== null}
          onClick={() => handleSwitchPortal('STUDENT')}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-indigo-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold text-left"
        >
          {switchingRole === 'STUDENT' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <GraduationCap className="w-4 h-4" />
          )}
          <span>Cổng Học Sinh</span>
        </button>
      </div>
    </nav>
  );
}
