'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCheck,
  GraduationCap,
} from 'lucide-react';
import {
  DemoNotification,
  loadDemoNotifications,
  markAllDemoNotificationsRead,
  markDemoNotificationRead,
} from '@/lib/demo-sync';

const FILTER_TABS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'UNREAD', label: 'Chưa đọc' },
  { key: 'URGENT', label: 'Khẩn cấp' },
  { key: 'ACADEMIC', label: 'Học tập' },
  { key: 'EVENT', label: 'Sự kiện' },
];

export default function ParentNotificationsPage() {
  const [items, setItems] = useState<DemoNotification[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');

  useEffect(() => {
    const refresh = () => setItems(loadDemoNotifications());
    refresh();
    window.addEventListener('classo:notifications-updated', refresh);
    return () => window.removeEventListener('classo:notifications-updated', refresh);
  }, []);

  const unreadCount = useMemo(() => items.filter((i) => !i.readByParent).length, [items]);

  const filtered = useMemo(() => {
    if (activeFilter === 'ALL') return items;
    if (activeFilter === 'UNREAD') return items.filter((i) => !i.readByParent);
    if (activeFilter === 'URGENT') return items.filter((i) => i.priority === 'URGENT' || i.category === 'URGENT');
    return items.filter((i) => i.category === activeFilter);
  }, [items, activeFilter]);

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
                Thông báo của con: Trần Văn C
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Lớp 10A1 · THPT Chu Văn An · {unreadCount} thông báo chưa đọc
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => setItems(markAllDemoNotificationsRead('PARENT'))}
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
        {/* Filter Pills */}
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
              {t.key === 'UNREAD' && unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-sm text-slate-500">
              Không có thông báo nào trong mục này.
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => setItems(markDemoNotificationRead(item.id, 'PARENT'))}
                className={`rounded-2xl border p-5 cursor-pointer transition shadow-xs ${
                  item.readByParent
                    ? 'bg-white border-slate-200/80 hover:border-slate-300'
                    : 'bg-blue-50/70 border-blue-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!item.readByParent && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                        MỚI
                      </span>
                    )}
                    {item.priority === 'URGENT' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        KHẨN CẤP
                      </span>
                    )}
                    <span className="text-[11px] font-semibold text-slate-500">
                      {item.senderName}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">{item.createdAt}</span>
                </div>

                <h2 className="text-base font-bold text-slate-900 mt-2">{item.title}</h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{item.content}</p>
                <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Phạm vi: {item.targetLabel}</span>
                  <span className={item.readByParent ? 'text-emerald-600 font-semibold' : 'text-blue-600 font-semibold'}>
                    {item.readByParent ? '✓ Đã xem' : 'Chạm để đánh dấu đã đọc'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
