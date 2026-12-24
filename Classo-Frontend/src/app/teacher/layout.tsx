'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, LogOut } from 'lucide-react';
import { TeacherSidebarNav } from '@/components/teacher/TeacherSidebarNav';
import { ClassoAiAssistant } from '@/components/rag/ClassoAiAssistant';
import {
  clearStoredSession,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  switchSeededRoleSession,
} from '@/lib/api';

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const loadTeacherProfile = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    try {
      let me = await fetchCurrentProfile();
      if (me.currentRole !== 'TEACHER' && me.currentRole !== 'SCHOOL_NURSE') {
        await switchSeededRoleSession('TEACHER');
        me = await fetchCurrentProfile();
      }
      setProfile(me);
    } catch {
      // handled on 401
    }
  }, [pathname, router]);

  useEffect(() => {
    void loadTeacherProfile();
    const onAuth = () => void loadTeacherProfile();
    window.addEventListener('classo:auth-changed', onAuth);
    return () => window.removeEventListener('classo:auth-changed', onAuth);
  }, [loadTeacherProfile]);

  const homeroomName = profile?.teacherProfile?.homeroomClasses?.[0]?.name;
  const specialty = profile?.teacherProfile?.specialtySubject;

  const handleLogout = () => {
    clearStoredSession();
    router.push('/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 z-30">
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-md">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight block leading-tight">CLASSO</span>
            <span className="text-[11px] text-emerald-400 font-medium">Teacher Workspace</span>
          </div>
        </div>

        <div className="p-4 mx-3 my-3 bg-slate-800/60 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400 font-medium mb-1">
            {profile?.currentRole === 'SCHOOL_NURSE' ? 'Y tế trường đang đăng nhập:' : 'Giáo viên đang đăng nhập:'}
          </div>
          <div className="text-sm font-semibold text-slate-100 truncate">
            {profile?.fullName || 'Đang tải hồ sơ...'}
          </div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1 truncate">
            {profile?.currentRole === 'SCHOOL_NURSE'
              ? 'Phòng Y tế học đường'
              : homeroomName
                ? `GVCN Lớp ${homeroomName}`
                : 'GV Bộ môn'}
            {specialty ? ` · ${specialty}` : ''}
          </div>
        </div>

        <TeacherSidebarNav />

        <div className="p-3 border-t border-slate-800 bg-slate-900/80">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-between p-2 rounded-lg text-xs font-semibold text-slate-300 hover:text-rose-300 hover:bg-slate-800 transition"
          >
            <span>Đăng xuất ({profile?.phone || 'GV'})</span>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-800">Không gian làm việc Giáo viên</h1>
            {homeroomName && (
              <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                GVCN Lớp {homeroomName}
              </span>
            )}
          </div>
          <div className="text-xs font-semibold text-slate-600">
            {profile?.currentSchool?.name || 'Trường học'}
            {profile?.currentAcademicYear ? ` · Năm học ${profile.currentAcademicYear.name}` : ''}
          </div>
        </header>

        <main className="p-8 flex-1">{children}</main>
      </div>
      <ClassoAiAssistant role="TEACHER" />
    </div>
  );
}
