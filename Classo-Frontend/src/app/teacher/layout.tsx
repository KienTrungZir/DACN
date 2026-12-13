import React from 'react';
import { GraduationCap } from 'lucide-react';
import { TeacherSidebarNav } from '@/components/teacher/TeacherSidebarNav';

export default function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
          <div className="text-xs text-slate-400 font-medium mb-1">Giáo viên Chủ nhiệm:</div>
          <div className="text-sm font-semibold text-slate-100 truncate">Thầy Nguyễn Văn A</div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1">
            Lớp chủ nhiệm: 10A1 · Môn Toán
          </div>
        </div>

        <TeacherSidebarNav />
      </aside>

      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-800">Không gian làm việc Giáo viên</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
              GVCN Lớp 10A1
            </span>
          </div>
          <div className="text-xs font-semibold text-slate-600">
            THPT Chu Văn An · Năm học 2026 - 2027
          </div>
        </header>

        <main className="p-8 flex-1">{children}</main>
      </div>
    </div>
  );
}
