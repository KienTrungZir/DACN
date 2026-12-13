'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  CheckSquare,
  ClipboardEdit,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Newspaper,
  Shield,
} from 'lucide-react';
import { loadDemoLeaves, loadDemoNotifications } from '@/lib/demo-sync';

export function TeacherSidebarNav() {
  const pathname = usePathname();
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  useEffect(() => {
    const refresh = () => {
      const items = loadDemoLeaves();
      setPendingCount(items.filter((i) => i.status === 'PENDING').length);
      const notifs = loadDemoNotifications();
      setUnreadNotifCount(notifs.filter((n) => !n.readByTeacher && n.senderRole === 'SCHOOL_ADMIN').length);
    };
    refresh();
    window.addEventListener('classo:leaves-updated', refresh);
    window.addEventListener('classo:notifications-updated', refresh);
    return () => {
      window.removeEventListener('classo:leaves-updated', refresh);
      window.removeEventListener('classo:notifications-updated', refresh);
    };
  }, []);

  const navClass = (active: boolean) =>
    `flex items-center justify-between px-3 py-2.5 rounded-lg transition text-sm font-medium ${
      active ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-300 hover:text-white hover:bg-slate-800'
    }`;

  return (
    <nav className="flex-1 px-3 space-y-1">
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
          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-bold">
            {pendingCount}
          </span>
        )}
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
          <span className="px-2 py-0.5 rounded-full bg-blue-500 text-white text-[11px] font-bold">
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
          Chuyển phân hệ (Demo)
        </div>
        <Link
          href="/admin/classes"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-blue-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold"
        >
          <Shield className="w-4 h-4" />
          <span>Cổng BGH / Admin</span>
        </Link>
        <Link
          href="/parent"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-amber-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold"
        >
          <HeartHandshake className="w-4 h-4" />
          <span>Cổng Phụ Huynh</span>
        </Link>
        <Link
          href="/student"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-indigo-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold"
        >
          <GraduationCap className="w-4 h-4" />
          <span>Cổng Học Sinh</span>
        </Link>
      </div>
    </nav>
  );
}
