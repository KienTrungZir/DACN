'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getDefaultPathForRole, getStoredToken, getStoredUser } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token = getStoredToken();
    const user = getStoredUser();
    if (token && user?.currentRole) {
      router.replace(getDefaultPathForRole(user.currentRole));
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-300">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span>Đang kiểm tra phiên đăng nhập Classo...</span>
      </div>
    </div>
  );
}
