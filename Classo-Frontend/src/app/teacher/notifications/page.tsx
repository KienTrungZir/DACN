'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Loader2,
  MailOpen,
  Send,
  Users,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

type Category = 'GENERAL' | 'ACADEMIC' | 'EVENT';

interface NotificationItem {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: 'NORMAL' | 'URGENT';
  targetScope: 'ALL_SCHOOL' | 'GRADE' | 'CLASS' | 'USER';
  targetClassName?: string;
  targetUserName?: string;
  senderName: string;
  isRead: boolean;
  readCount: number;
  requireAcknowledge?: boolean;
  acknowledgedCount?: number;
  createdAt: string;
}

interface RecipientsSummary {
  classes: Array<{
    id: string;
    name: string;
    studentCount: number;
    recipientCount: number;
  }>;
  users: Array<{
    id: string;
    label: string;
  }>;
}

export default function TeacherNotificationsPage() {
  const [tab, setTab] = useState<'COMPOSE' | 'INBOX'>('COMPOSE');
  const [sentItems, setSentItems] = useState<NotificationItem[]>([]);
  const [inboxItems, setInboxItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recipients, setRecipients] = useState<RecipientsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [scope, setScope] = useState<'CLASS' | 'USER'>('CLASS');
  const [classId, setClassId] = useState('');
  const [userId, setUserId] = useState('');
  const [category, setCategory] = useState<Category>('ACADEMIC');
  const [requireAcknowledge, setRequireAcknowledge] = useState<boolean>(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sentRes, inboxRes, recRes] = await Promise.all([
        apiJson<{ items: NotificationItem[] }>('/notifications/sent?limit=30'),
        apiJson<{ items: NotificationItem[]; unreadCount: number }>('/notifications/inbox?limit=30'),
        apiJson<RecipientsSummary>('/notifications/recipients'),
      ]);
      setSentItems(sentRes?.items ?? []);
      setInboxItems(inboxRes?.items ?? []);
      setUnreadCount(inboxRes?.unreadCount ?? 0);
      setRecipients(recRes);
      if (recRes?.classes?.length && !classId) setClassId(recRes.classes[0].id);
      if (recRes?.users?.length && !userId) setUserId(recRes.users[0].id);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [classId, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setBanner({ type: 'err', text: 'Vui lòng nhập đầy đủ tiêu đề và nội dung.' });
      return;
    }

    setSending(true);
    setBanner(null);
    try {
      await apiJson('/notifications', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          category,
          priority: 'NORMAL',
          targetScope: scope,
          targetClassId: scope === 'CLASS' ? classId : undefined,
          targetUserId: scope === 'USER' ? userId : undefined,
          requireAcknowledge,
        }),
      });
      setTitle('');
      setContent('');
      setRequireAcknowledge(false);
      setBanner({
        type: 'ok',
        text: 'Đã lưu thông báo vào PostgreSQL & gửi realtime tới Phụ huynh / Học sinh!',
      });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await apiJson(`/notifications/${id}/read`, { method: 'PATCH' });
      window.dispatchEvent(new Event('classo:notifications-updated'));
      await loadData();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiJson('/notifications/read-all', { method: 'PATCH' });
      window.dispatchEvent(new Event('classo:notifications-updated'));
      await loadData();
    } catch {
      // ignore
    }
  };

  const selectedClass = recipients?.classes?.find((c) => c.id === classId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-emerald-600" />
            Thông báo Lớp học &amp; Hộp thư BGH
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gửi thông báo tới Phụ huynh lớp phụ trách từ CSDL hoặc theo dõi chỉ đạo từ Ban Giám Hiệu.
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
            Hộp thư nhận
            {unreadCount > 0 && (
              <span className="inline-flex items-center whitespace-nowrap px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px]">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-sm font-medium flex items-center gap-2 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {banner.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Đang tải thông báo từ PostgreSQL...</span>
        </div>
      ) : tab === 'COMPOSE' ? (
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
                <div className="text-[11px] text-slate-500">
                  {selectedClass ? `${selectedClass.recipientCount} PH & HS` : 'Phụ huynh & HS'}
                </div>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Lớp phụ trách (CSDL)
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                >
                  {recipients?.classes?.map((c) => (
                    <option key={c.id} value={c.id}>
                      Lớp {c.name} ({c.studentCount} học sinh)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phụ huynh (CSDL)
                </label>
                <select
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                >
                  {recipients?.users?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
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
                required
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
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Nhập nội dung gửi tới Phụ huynh..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={requireAcknowledge}
                onChange={(e) => setRequireAcknowledge(e.target.checked)}
                className="mt-0.5 rounded border-amber-400 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-xs text-amber-950 leading-snug">
                <strong>Yêu cầu Phụ huynh bấm &quot;Đã đọc và xác nhận&quot;</strong>
              </span>
            </label>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Gửi thông báo ngay</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Thông báo bạn đã gửi</h2>
              <span className="text-xs font-semibold text-slate-500">{sentItems.length} tin</span>
            </div>
            {sentItems.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Bạn chưa gửi thông báo nào.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {sentItems.map((item) => (
                  <div key={item.id} className="p-5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Users className="w-3.5 h-3.5" />
                        {item.targetScope === 'CLASS'
                          ? `Lớp ${item.targetClassName || ''}`
                          : `Cá nhân: ${item.targetUserName || ''}`}
                      </span>
                      <span>{new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{item.title}</div>
                    <p className="text-xs text-slate-600">{item.content}</p>
                    <div className="text-[11px] text-slate-500 pt-1 flex items-center justify-between gap-2">
                      <span>
                        Đã đọc: <strong>{item.readCount} lượt</strong>
                        {item.requireAcknowledge
                          ? ` · Đã xác nhận: ${item.acknowledgedCount ?? 0}`
                          : ''}
                      </span>
                      {item.requireAcknowledge && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const r = await apiJson<{ remindedCount: number }>(
                                `/notifications/${item.id}/remind`,
                                { method: 'POST' },
                              );
                              setBanner({
                                type: 'ok',
                                text: `Đã gửi nhắc lại tới ${r.remindedCount} phụ huynh chưa xác nhận!`,
                              });
                            } catch (err) {
                              setBanner({ type: 'err', text: (err as Error).message });
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold"
                        >
                          Nhắc PH chưa xác nhận
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MailOpen className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-bold text-slate-900">Hộp thư thông báo của bạn</h2>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Đánh dấu tất cả đã đọc
              </button>
            )}
          </div>
          {inboxItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">Hộp thư trống.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {inboxItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => !item.isRead && handleMarkRead(item.id)}
                  className={`p-5 cursor-pointer transition ${
                    item.isRead ? 'bg-white hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!item.isRead && (
                        <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                      )}
                      {item.priority === 'URGENT' && (
                        <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          KHẨN
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-500">
                        {item.senderName}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">
                      {new Date(item.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-1.5">{item.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
