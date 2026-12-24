'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckSquare,
  GraduationCap,
  HeartHandshake,
  Loader2,
  Lock,
  Phone,
  Pill,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  getDefaultPathForRole,
  loginWithCredentials,
  SEEDED_ROLE_ACCOUNTS,
  UserRole,
} from '@/lib/api';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [quickLoadingRole, setQuickLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const redirectAfterLogin = (role: UserRole, defaultPath: string) => {
    const nextParam = searchParams.get('next');
    if (nextParam && nextParam.startsWith('/') && !nextParam.startsWith('/login')) {
      router.push(nextParam);
      return;
    }
    router.push(defaultPath || getDefaultPathForRole(role));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !password) return;
    setError(null);
    setLoading(true);
    try {
      const res = await loginWithCredentials(phone, password);
      redirectAfterLogin(res.user.currentRole, getDefaultPathForRole(res.user.currentRole));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSeededLogin = async (
    roleKey: keyof typeof SEEDED_ROLE_ACCOUNTS,
  ) => {
    const acc = SEEDED_ROLE_ACCOUNTS[roleKey];
    setError(null);
    setQuickLoadingRole(roleKey);
    try {
      const res = await loginWithCredentials(acc.phone, acc.password);
      router.push(acc.defaultPath || getDefaultPathForRole(res.user.currentRole));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setQuickLoadingRole(null);
    }
  };

  const quickButtons: Array<{
    role: keyof typeof SEEDED_ROLE_ACCOUNTS;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    colorClass: string;
  }> = [
    {
      role: 'SCHOOL_ADMIN',
      title: 'Ban Giám Hiệu / Admin',
      subtitle: 'SĐT: 0900000002 · Quản trị trường',
      icon: Shield,
      colorClass: 'border-blue-200 hover:border-blue-500 hover:bg-blue-50/70 text-blue-700',
    },
    {
      role: 'TEACHER',
      title: 'Giáo viên (GVCN 5A1)',
      subtitle: 'SĐT: 0900000003 · Điểm danh & Sổ điểm',
      icon: CheckSquare,
      colorClass:
        'border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50/70 text-emerald-700',
    },
    {
      role: 'SCHOOL_NURSE',
      title: 'Y tế trường (Phòng Y tế)',
      subtitle: 'SĐT: 0900000006 · Duyệt đơn thuốc & Dị ứng',
      icon: Pill,
      colorClass:
        'border-rose-200 hover:border-rose-500 hover:bg-rose-50/70 text-rose-700',
    },
    {
      role: 'PARENT',
      title: 'Phụ huynh Học sinh',
      subtitle: 'SĐT: 0900000004 · Theo dõi con & Xin nghỉ',
      icon: HeartHandshake,
      colorClass: 'border-amber-200 hover:border-amber-500 hover:bg-amber-50/70 text-amber-700',
    },
    {
      role: 'STUDENT',
      title: 'Học sinh Lớp 5A1',
      subtitle: 'SĐT: 0900000005 · TKB, Điểm & Bài tập',
      icon: GraduationCap,
      colorClass:
        'border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50/70 text-indigo-700',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200/80">
        {/* Left Branding Panel */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight">CLASSO</div>
                <div className="text-xs text-blue-400 font-medium">
                  Multi-Tenant Education Platform
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold leading-snug">
                Quản lý Trường học &amp; Sổ Liên Lạc Điện Tử Thông Minh
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Xác thực trực tiếp qua PostgreSQL &amp; JWT RBAC/ABAC, cách ly dữ liệu đa trường
                theo <code className="text-blue-300">school_id</code> và bảo vệ dữ liệu trẻ em theo
                Nghị định 13/2023/NĐ-CP.
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="font-semibold text-slate-200">Bảo mật &amp; Kiểm toán dữ liệu thật</div>
            <div>Mọi phiên đăng nhập và thao tác nhạy cảm đều được xác thực qua NestJS API.</div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-8 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Đăng nhập hệ thống</h2>
            <p className="text-xs text-slate-500 mt-1">
              Nhập số điện thoại và mật khẩu tài khoản nhà trường cấp để tiếp tục.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Số điện thoại đăng nhập
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  placeholder="Ví dụ: 0900000002"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="Nhập mật khẩu..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || quickLoadingRole !== null}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Đăng nhập</span>
            </button>
          </form>

          {/* 1-Tap Real DB Login for 4 Seeded Roles */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Đăng nhập nhanh bằng tài khoản mẫu trong PostgreSQL (JWT thật):</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickButtons.map((btn) => {
                const Icon = btn.icon;
                const isBusy = quickLoadingRole === btn.role;
                return (
                  <button
                    key={btn.role}
                    type="button"
                    disabled={loading || quickLoadingRole !== null}
                    onClick={() => handleQuickSeededLogin(btn.role)}
                    className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${btn.colorClass}`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{btn.title}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {btn.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
