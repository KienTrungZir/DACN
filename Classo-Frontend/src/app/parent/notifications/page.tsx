'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCheck,
  GraduationCap,
  Loader2,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  switchSeededRoleSession,
} from '@/lib/api';

interface InboxNotification {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: 'NORMAL' | 'URGENT';
  targetScope: 'ALL_SCHOOL' | 'GRADE' | 'CLASS' | 'USER';
  targetGrade?: number;
  targetClassName?: string;
  senderName: string;
  isRead: boolean;
  requireAcknowledge?: boolean;
  isAcknowledged?: boolean;
  createdAt: string;
}

const FILTER_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'ACK_REQUIRED', label: 'Cần xác nhận' },
  { key: 'UNREAD', label: 'Chưa đọc' },
  { key: 'URGENT', label: 'Khẩn cấp' },
  { key: 'ACADEMIC', label: 'Học tập' },
  { key: 'EVENT', label: 'Sự kiện' },
];

export default function ParentNotificationsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [items, setItems] = useState<InboxNotification[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent/notifications');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let me = await fetchCurrentProfile();
      if (me.currentRole !== 'PARENT') {
        await switchSeededRoleSession('PARENT');
        me = await fetchCurrentProfile();
      }
      setProfile(me);

      const res = await apiJson<{ items: InboxNotification[] }>('/notifications/inbox?limit=50');
      setItems(res?.items ?? []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const unreadCount = useMemo(() => items.filter((i) => !i.isRead).length, [items]);
  const pendingAckCount = useMemo(
    () => items.filter((i) => i.requireAcknowledge && !i.isAcknowledged).length,
    [items],
  );
  const [ackingId, setAckingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (activeFilter === 'ALL') return items;
    if (activeFilter === 'ACK_REQUIRED') {
      return items.filter((i) => i.requireAcknowledge && !i.isAcknowledged);
    }
    if (activeFilter === 'UNREAD') return items.filter((i) => !i.isRead);
    if (activeFilter === 'URGENT') {
      return items.filter((i) => i.priority === 'URGENT' || i.category === 'URGENT');
    }
    return items.filter((i) => i.category === activeFilter);
  }, [items, activeFilter]);

  const handleAcknowledge = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setAckingId(id);
    try {
      await apiJson(`/notifications/${id}/acknowledge`, { method: 'PATCH' });
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, isAcknowledged: true } : n)),
      );
    } catch {
      // ignore
    } finally {
      setAckingId(null);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await apiJson(`/notifications/${id}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  };

  const handleMarkAll = async () => {
    try {
      await apiJson('/notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const firstChild = profile?.children?.[0];

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Header */}
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <Link
              href="/parent"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Về Cổng Phụ Huynh
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
                <GraduationCap className="w-4 h-4 text-white" />
              </div>
              <span className="text-xs font-bold tracking-wider text-blue-400 uppercase">
                HỘP THƯ THÔNG BÁO
              </span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Bell className="w-6 h-6 text-amber-400" />
                Hộp thư của {profile?.fullName || 'Phụ huynh'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {firstChild
                  ? `Con: ${firstChild.fullName} (Lớp ${firstChild.currentClass?.name || ''}) · `
                  : ''}
                {profile?.currentSchool?.name || ''} · {unreadCount} thông báo chưa đọc
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition shrink-0"
              >
                <CheckCheck className="w-4 h-4" />
                Đọc tất cả
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-2 flex items-center gap-1.5 overflow-x-auto">
          {FILTER_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveFilter(t.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                activeFilter === t.key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
              {t.key === 'ACK_REQUIRED' && pendingAckCount > 0 ? ` (${pendingAckCount})` : ''}
              {t.key === 'UNREAD' && unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white py-14 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang tải hộp thư thông báo từ PostgreSQL...</span>
          </div>
        ) : error ? (
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
            Không có thông báo nào trong mục này.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => !item.isRead && handleMarkRead(item.id)}
                className={`rounded-2xl border p-5 cursor-pointer transition shadow-xs ${
                  item.isRead
                    ? 'bg-white border-slate-200/80 hover:border-slate-300'
                    : 'bg-blue-50/70 border-blue-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!item.isRead && (
                      <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                        MỚI
                      </span>
                    )}
                    {item.priority === 'URGENT' && (
                      <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        KHẨN CẤP
                      </span>
                    )}
                    {item.requireAcknowledge && !item.isAcknowledged && (
                      <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        CẦN XÁC NHẬN
                      </span>
                    )}
                    {item.requireAcknowledge && item.isAcknowledged && (
                      <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        ✓ ĐÃ XÁC NHẬN
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-slate-500">
                      {item.senderName}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {new Date(item.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>

                <h2 className="text-base font-bold text-slate-900 mt-2">{item.title}</h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{item.content}</p>
                <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Phạm vi:{' '}
                    {item.targetScope === 'ALL_SCHOOL'
                      ? 'Toàn trường'
                      : item.targetScope === 'GRADE'
                      ? `Khối ${item.targetGrade}`
                      : item.targetScope === 'CLASS'
                      ? `Lớp ${item.targetClassName || ''}`
                      : 'Gửi riêng gia đình'}
                  </span>
                  <div className="flex items-center gap-2">
                    {item.requireAcknowledge && !item.isAcknowledged ? (
                      <button
                        type="button"
                        disabled={ackingId === item.id}
                        onClick={(e) => handleAcknowledge(e, item.id)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition inline-flex items-center gap-1.5"
                      >
                        {ackingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCheck className="w-3.5 h-3.5" />
                        )}
                        Tôi đã đọc và xác nhận
                      </button>
                    ) : (
                      <span
                        className={
                          item.isRead
                            ? 'text-emerald-600 font-semibold'
                            : 'text-blue-600 font-semibold'
                        }
                      >
                        {item.isAcknowledged
                          ? '✓ Đã đọc và xác nhận'
                          : item.isRead
                            ? '✓ Đã xem'
                            : 'Chạm để đánh dấu đã đọc'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
