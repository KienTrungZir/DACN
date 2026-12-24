'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
  Loader2,
  Sparkles,
  Video,
  CreditCard,
  Utensils,
  FileSignature,
  Pill,
} from 'lucide-react';
import { switchSeededRoleSession } from '@/lib/api';

const navItems = [
  { href: '/admin', label: 'Tổng quan', icon: LayoutDashboard, exact: true },
  { href: '/admin/classes', label: 'Quản lý Khối & Lớp', icon: School },
  { href: '/admin/teachers', label: 'Giáo viên & Phân công', icon: Users },
  { href: '/admin/students', label: 'Hồ sơ Học sinh', icon: BookOpen },
  { href: '/admin/timetable', label: 'Thời khóa biểu', icon: Calendar },
  { href: '/admin/notifications', label: 'Thông báo đẩy', icon: Bell },
  { href: '/admin/consents', label: 'Phiếu đồng ý điện tử', icon: FileSignature },
  { href: '/admin/tuition', label: 'Học phí & Đối soát', icon: CreditCard },
  { href: '/admin/meals', label: 'Bán trú & Thực đơn', icon: Utensils },
  { href: '/admin/medications', label: 'Y tế & Dặn thuốc', icon: Pill },
  { href: '/feed', label: 'Bảng tin trường', icon: Newspaper },
  { href: '/chat', label: 'Tin nhắn Realtime', icon: MessageSquare },
  { href: '/admin/audit', label: 'Khóa sổ & Kiểm toán', icon: ShieldAlert },
  { href: '/admin/cameras', label: 'Quản lý Camera & AI', icon: Video },
  { href: '/admin/rag', label: 'Kho tri thức AI (RAG)', icon: Sparkles },
  { href: '/admin/settings', label: 'Cài đặt hệ thống', icon: Settings },
];

export function AdminSidebarNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [switchingRole, setSwitchingRole] = useState<string | null>(null);

  const handleSwitchPortal = async (role: 'TEACHER' | 'PARENT' | 'STUDENT') => {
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

      <div className="pt-4 mt-4 border-t border-slate-800 space-y-1">
        <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Chuyển tài khoản DB (JWT thật)
        </div>
        <button
          type="button"
          disabled={switchingRole !== null}
          onClick={() => handleSwitchPortal('TEACHER')}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-emerald-300 hover:text-white hover:bg-slate-800 transition text-xs font-semibold text-left"
        >
          {switchingRole === 'TEACHER' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckSquare className="w-4 h-4" />
          )}
          <span>Cổng Giáo Viên (GVCN 5A1)</span>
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
