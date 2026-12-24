'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Calendar,
  Check,
  ChevronDown,
  GraduationCap,
  LogOut,
} from 'lucide-react';
import { AdminSidebarNav } from '@/components/admin/AdminSidebarNav';
import { ClassoAiAssistant } from '@/components/rag/ClassoAiAssistant';
import {
  apiJson,
  clearStoredSession,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  switchSeededRoleSession,
} from '@/lib/api';

const PAGE_TITLES: Array<{ prefix: string; title: string; exact?: boolean }> = [
  { prefix: '/admin', title: 'Tổng quan Điều hành Toàn trường', exact: true },
  { prefix: '/admin/classes', title: 'Cơ cấu Trường học & Quản lý Lớp' },
  { prefix: '/admin/teachers', title: 'Đội ngũ Giáo viên & Phân công Giảng dạy' },
  { prefix: '/admin/students/import', title: 'Import Hàng loạt Học sinh (Excel)' },
  { prefix: '/admin/students', title: 'Hồ sơ Học sinh & Phụ huynh Liên kết' },
  { prefix: '/admin/timetable', title: 'Xếp Thời khóa biểu Tuần' },
  { prefix: '/admin/notifications', title: 'Trung tâm Thông báo đẩy Toàn trường' },
  { prefix: '/admin/audit', title: 'Khóa Sổ điểm & Nhật ký Kiểm toán' },
  { prefix: '/admin/cameras', title: 'Quản lý Camera Lớp học & AI An toàn Học đường' },
  { prefix: '/admin/rag', title: 'Kho Tri Thức AI (Classo RAG · pgvector)' },
  { prefix: '/admin/settings', title: 'Cài đặt Hệ thống & Niên khóa' },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [semDropdownOpen, setSemDropdownOpen] = useState(false);

  const loadContext = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    try {
      let me = await fetchCurrentProfile();
      if (me.currentRole !== 'SCHOOL_ADMIN' && me.currentRole !== 'SUPER_ADMIN') {
        await switchSeededRoleSession('SCHOOL_ADMIN');
        me = await fetchCurrentProfile();
      }
      setProfile(me);

      const inbox = await apiJson<{ unreadCount: number }>('/notifications/inbox?limit=5');
      setUnreadCount(inbox?.unreadCount ?? 0);
    } catch {
      // Error state handled by individual pages or redirect on 401
    }
  }, [pathname, router]);

  useEffect(() => {
    void loadContext();
    const onRefresh = () => void loadContext();
    window.addEventListener('classo:auth-changed', onRefresh);
    window.addEventListener('classo:school-updated', onRefresh);
    return () => {
      window.removeEventListener('classo:auth-changed', onRefresh);
      window.removeEventListener('classo:school-updated', onRefresh);
    };
  }, [loadContext]);

  const pageTitle = useMemo(() => {
    for (const entry of PAGE_TITLES) {
      if (entry.exact ? pathname === entry.prefix : pathname.startsWith(entry.prefix)) {
        return entry.title;
      }
    }
    return 'Không gian Quản trị Trường học';
  }, [pathname]);

  const currentYear = profile?.currentAcademicYear;
  const currentSemester =
    currentYear?.semesters?.find((s) => s.isCurrent) ?? currentYear?.semesters?.[0] ?? null;

  const handleSelectSemester = async (semesterId: string) => {
    setSemDropdownOpen(false);
    try {
      await apiJson(`/academic-years/semesters/${semesterId}/set-current`, {
        method: 'PATCH',
      });
      await loadContext();
      window.dispatchEvent(new Event('classo:semester-changed'));
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    clearStoredSession();
    router.push('/login');
  };

  const initials = (profile?.fullName || 'AD')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* 1. Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 z-30">
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight block leading-tight">CLASSO</span>
            <span className="text-[11px] text-blue-400 font-medium">BGH Workspace</span>
          </div>
        </div>

        <div className="p-4 mx-3 my-3 bg-slate-800/60 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400 font-medium mb-1">Trường học đang quản lý:</div>
          <div className="text-sm font-semibold text-slate-100 truncate">
            {profile?.currentSchool?.name || 'Đang tải trường...'}
          </div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Mã trường: {profile?.currentSchool?.code || '—'}
          </div>
        </div>

        <AdminSidebarNav />

        {/* User Footer + Active Logout */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/80">
          <div className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/80 transition">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-300 font-bold flex items-center justify-center text-xs border border-blue-400/30 shrink-0">
                {initials}
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-semibold text-white truncate">
                  {profile?.fullName || 'Ban Giám Hiệu'}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {profile?.phone || 'SCHOOL_ADMIN'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-bold text-slate-800">{pageTitle}</h1>
            <div className="h-4 w-px bg-slate-200"></div>

            {/* Real Academic Year & Semester Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSemDropdownOpen((v) => !v)}
                className="flex items-center gap-2 bg-blue-50 hover:bg-blue-100/80 text-blue-700 px-3 py-1.5 rounded-full text-xs font-semibold border border-blue-200 transition"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {currentYear
                    ? `Năm học: ${currentYear.name}${
                        currentSemester ? ` (${currentSemester.name})` : ''
                      }`
                    : 'Đang tải niên khóa...'}
                </span>
                <ChevronDown className="w-3 h-3 text-blue-500" />
              </button>

              {semDropdownOpen && currentYear && currentYear.semesters.length > 0 && (
                <div className="absolute left-0 mt-2 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-40">
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase text-slate-400">
                    Chọn học kỳ làm việc ({currentYear.name})
                  </div>
                  {currentYear.semesters.map((sem) => (
                    <button
                      key={sem.id}
                      type="button"
                      onClick={() => handleSelectSemester(sem.id)}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 flex items-center justify-between"
                    >
                      <span>{sem.name}</span>
                      {sem.isCurrent && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </button>
                  ))}
                  <div className="border-t border-slate-100 mt-1 pt-1 px-3 py-1">
                    <Link
                      href="/admin/settings"
                      onClick={() => setSemDropdownOpen(false)}
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Quản lý niên khóa &amp; cài đặt →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/notifications"
              title="Trung tâm thông báo"
              className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="whitespace-nowrap absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            <div className="text-right">
              <div className="text-xs font-semibold text-slate-800">
                {profile?.fullName || 'Ban Giám Hiệu'}
              </div>
              <div className="text-[11px] text-slate-500">Quản trị viên trường</div>
            </div>
          </div>
        </header>

        <main className="p-8 flex-1">{children}</main>
      </div>
      <ClassoAiAssistant role="SCHOOL_ADMIN" />
    </div>
  );
}
