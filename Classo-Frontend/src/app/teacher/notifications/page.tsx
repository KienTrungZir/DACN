'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  MailOpen,
  Send,
  Users,
} from 'lucide-react';
import {
  DemoNotification,
  DemoNotificationCategory,
  DemoNotificationScope,
  loadDemoNotifications,
  markAllDemoNotificationsRead,
  markDemoNotificationRead,
  pushDemoNotification,
} from '@/lib/demo-sync';

export default function TeacherNotificationsPage() {
  const [items, setItems] = useState<DemoNotification[]>([]);
  const [tab, setTab] = useState<'COMPOSE' | 'INBOX'>('COMPOSE');
  const [scope, setScope] = useState<'CLASS' | 'USER'>('CLASS');
  const [className, setClassName] = useState('10A1');
  const [recipient, setRecipient] = useState('PH Trần Văn B (con Trần Văn C - 10A1)');
  const [category, setCategory] = useState<DemoNotificationCategory>('ACADEMIC');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setItems(loadDemoNotifications());
    refresh();
    window.addEventListener('classo:notifications-updated', refresh);
    return () => window.removeEventListener('classo:notifications-updated', refresh);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const inboxFromAdmin = items.filter((i) => i.senderRole === 'SCHOOL_ADMIN');
  const sentByTeacher = items.filter((i) => i.senderRole === 'TEACHER');
  const unreadAdminCount = inboxFromAdmin.filter((i) => !i.readByTeacher).length;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Vui lòng nhập đầy đủ tiêu đề và nội dung.');
      return;
    }

    const targetScope: DemoNotificationScope = scope;
    const targetLabel =
      scope === 'CLASS' ? `Lớp ${className} (42 HS & PH)` : `Cá nhân: ${recipient}`;

    pushDemoNotification({
      title: title.trim(),
      content: content.trim(),
      category,
      priority: 'NORMAL',
      targetScope,
      targetLabel,
      senderName: 'GVCN Nguyễn Văn A',
      senderRole: 'TEACHER',
      totalRecipients: scope === 'CLASS' ? 42 : 1,
    });

    setTitle('');
    setContent('');
    showToast(`Đã gửi thông báo tới ${targetLabel} — đồng bộ ngay sang Cổng Phụ Huynh!`);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-emerald-600" />
            Thông báo Lớp học &amp; Hộp thư BGH
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gửi thông báo tới Phụ huynh lớp phụ trách hoặc theo dõi chỉ đạo từ Ban Giám Hiệu.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('COMPOSE')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              tab === 'COMPOSE' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Gửi cho Lớp / Phụ huynh
          </button>
          <button
            type="button"
            onClick={() => setTab('INBOX')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              tab === 'INBOX' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Hộp thư từ BGH
            {unreadAdminCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px]">
                {unreadAdminCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {tab === 'COMPOSE' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSend}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4 h-fit"
          >
            <h2 className="text-base font-bold text-slate-900">Soạn thông báo lớp</h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScope('CLASS')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  scope === 'CLASS'
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/15'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">Cả lớp phụ trách</div>
                <div className="text-[11px] text-slate-500">Gửi 42 Phụ huynh &amp; HS</div>
              </button>
              <button
                type="button"
                onClick={() => setScope('USER')}
                className={`p-2.5 rounded-xl border text-left transition ${
                  scope === 'USER'
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-600/15'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">Phụ huynh cá nhân</div>
                <div className="text-[11px] text-slate-500">Nhắn riêng 1 gia đình</div>
              </button>
            </div>

            {scope === 'CLASS' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lớp phụ trách</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                >
                  <option value="10A1">Lớp 10A1 (GVCN)</option>
                  <option value="10A2">Lớp 10A2 (GV Bộ môn Toán)</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phụ huynh</label>
                <select
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                >
                  <option value="PH Trần Văn B (con Trần Văn C - 10A1)">
                    PH Trần Văn B (con Trần Văn C - 10A1)
                  </option>
                  <option value="PH Lê Thị Minh (con Lê Hoàng Nam - 10A1)">
                    PH Lê Thị Minh (con Lê Hoàng Nam - 10A1)
                  </option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DemoNotificationCategory)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              >
                <option value="ACADEMIC">Học tập &amp; Bài tập</option>
                <option value="GENERAL">Sinh hoạt lớp</option>
                <option value="EVENT">Hoạt động ngoại khóa</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Nhắc lịch kiểm tra 15 phút môn Toán..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nội dung</label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Nhập nội dung gửi tới Phụ huynh..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              Gửi thông báo ngay
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Thông báo bạn đã gửi</h2>
              <span className="text-xs font-semibold text-slate-500">{sentByTeacher.length} tin</span>
            </div>
            <div className="divide-y divide-slate-100">
              {sentByTeacher.map((item) => (
                <div key={item.id} className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Users className="w-3.5 h-3.5" />
                      {item.targetLabel}
                    </span>
                    <span>{item.createdAt}</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{item.title}</div>
                  <p className="text-xs text-slate-600">{item.content}</p>
                  <div className="text-[11px] text-slate-500 pt-1">
                    Đã đọc: <strong>{item.readCount}/{item.totalRecipients}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MailOpen className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Thông báo từ Ban Giám Hiệu</h2>
            </div>
            {unreadAdminCount > 0 && (
              <button
                type="button"
                onClick={() => setItems(markAllDemoNotificationsRead('TEACHER'))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100">
            {inboxFromAdmin.map((item) => (
              <div
                key={item.id}
                onClick={() => setItems(markDemoNotificationRead(item.id, 'TEACHER'))}
                className={`p-5 cursor-pointer transition ${
                  item.readByTeacher ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!item.readByTeacher && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    )}
                    {item.priority === 'URGENT' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        KHẨN
                      </span>
                    )}
                    <span className="text-xs font-semibold text-slate-500">{item.targetLabel}</span>
                  </div>
                  <span className="text-xs text-slate-400">{item.createdAt}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">{item.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
