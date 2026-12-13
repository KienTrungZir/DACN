import React from 'react';
import {
  GraduationCap,
  Calendar,
  Bell,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { AdminSidebarNav } from '@/components/admin/AdminSidebarNav';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* 1. Sidebar Navigation */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed inset-y-0 z-30">
        {/* Brand / Logo */}
        <div className="h-16 flex items-center px-6 border-b border-slate-800 gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight block leading-tight">CLASSO</span>
            <span className="text-[11px] text-blue-400 font-medium">BGH Workspace</span>
          </div>
        </div>

        {/* School Info Box */}
        <div className="p-4 mx-3 my-3 bg-slate-800/60 rounded-xl border border-slate-700/50">
          <div className="text-xs text-slate-400 font-medium mb-1">Trường học đang quản lý:</div>
          <div className="text-sm font-semibold text-slate-100 truncate">THPT Chu Văn An</div>
          <div className="text-[11px] text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Hệ thống đang hoạt động
          </div>
        </div>

        {/* Dynamic Menu Items */}
        <AdminSidebarNav />

        {/* User Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-900/80">
          <div className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-800/80 transition cursor-pointer">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-300 font-bold flex items-center justify-center text-xs border border-blue-400/30">
                LN
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-semibold text-white truncate">Lê Hoàng Nam</div>
                <div className="text-[11px] text-slate-400 truncate">Hiệu trưởng / Admin</div>
              </div>
            </div>
            <LogOut className="w-4 h-4 text-slate-400 hover:text-rose-400 transition" />
          </div>
        </div>
      </aside>

      {/* 2. Main Workspace Layout */}
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="text-lg font-bold text-slate-800">Cơ cấu Trường học & Quản lý Lớp</h1>
            <div className="h-4 w-px bg-slate-200"></div>
            <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-medium border border-blue-200">
              <Calendar className="w-3.5 h-3.5" />
              <span>Năm học: 2026 - 2027 (Học kỳ 1)</span>
              <ChevronDown className="w-3 h-3 text-blue-500 cursor-pointer" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500"></span>
            </button>
            <div className="text-right">
              <div className="text-xs font-semibold text-slate-800">Thầy Lê Hoàng Nam</div>
              <div className="text-[11px] text-slate-500">Ban Giám Hiệu</div>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-8 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
