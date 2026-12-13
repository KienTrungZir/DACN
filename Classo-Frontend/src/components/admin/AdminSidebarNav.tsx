'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  School,
  Users,
  BookOpen,
  Calendar,
  Settings,
  CheckSquare,
  HeartHandshake,
  ShieldAlert,
  Bell,
  GraduationCap,
  Newspaper,
  MessageSquare,
} from 'lucide-react';

const navItems = [
  { href: '/admin', label: 'Tổng quan', icon: LayoutDashboard, exact: true },
  { href: '/admin/classes', label: 'Quản lý Khối & Lớp', icon: School },
  { href: '/admin/teachers', label: 'Giáo viên & Phân công', icon: Users },
  { href: '/admin/students', label: 'Hồ sơ Học sinh', icon: BookOpen },
  { href: '/admin/timetable', label: 'Thời khóa biểu', icon: Calendar },
  { href: '/admin/notifications', label: 'Thông báo đẩy', icon: Bell },
  { href: '/feed', label: 'Bảng tin trường', icon: Newspaper },
  { href: '/chat', label: 'Tin nhắn Realtime', icon: MessageSquare },
  { href: '/admin/audit', label: 'Khóa sổ & Kiểm toán', icon: ShieldAlert },
  { href: '/admin/settings', label: 'Cài đặt hệ thống', icon: Settings },
];

export function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
      {navItems.map((item) => {
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition text-sm font-medium ${
              isActive
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Icon className={`w-4 h-4 ${isActive ? 'text-blue-200' : 'text-slate-400'}`} />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="pt-4 mt-4 border-t border-slate-800">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Chuyển phân hệ (Demo)
        </div>
        <Link
          href="/teacher/attendance"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-emerald-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold"
        >
          <CheckSquare className="w-4 h-4" />
          <span>Cổng Giáo Viên (Điểm danh)</span>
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
