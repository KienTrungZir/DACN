'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Eye,
  Filter,
  Loader2,
  Megaphone,
  Send,
  Users,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

type TargetScope = 'ALL_SCHOOL' | 'GRADE' | 'CLASS' | 'USER';
type Category = 'GENERAL' | 'ACADEMIC' | 'EVENT' | 'ATTENDANCE' | 'URGENT';
type Priority = 'NORMAL' | 'URGENT';

interface SentNotificationItem {
  id: string;
  title: string;
  content: string;
  category: Category;
  priority: Priority;
  targetScope: TargetScope;
  targetGrade?: number;
  targetClassId?: string;
  targetClassName?: string;
  targetUserId?: string;
  targetUserName?: string;
  senderName: string;
  readCount: number;
  requireAcknowledge?: boolean;
  acknowledgedCount?: number;
  createdAt: string;
}

interface NotificationReceipts {
  notificationId: string;
  title: string;
  totalRecipients: number;
  acknowledgedCount: number;
  pendingCount: number;
  acknowledged: Array<{
    userId: string;
    fullName: string;
    phone: string;
    studentNames: string;
    acknowledgedAt: string;
  }>;
  pending: Array<{
    userId: string;
    fullName: string;
    phone: string;
    studentNames: string;
    hasRead: boolean;
  }>;
}

interface RecipientsSummary {
  totalSchoolRecipients: number;
  gradeCounts: Record<number, number>;
  classes: Array<{
    id: string;
    name: string;
    gradeLevel: number;
    homeroomTeacherName: string | null;
    studentCount: number;
    recipientCount: number;
  }>;
  users: Array<{
    id: string;
    fullName: string;
    phone: string;
    role: string;
    label: string;
  }>;
}

const CATEGORY_META: Record<Category, { label: string; badgeClass: string }> = {
  GENERAL: { label: 'Thông báo chung', badgeClass: 'bg-slate-100 text-slate-700' },
  ACADEMIC: { label: 'Học tập & Thi cử', badgeClass: 'bg-blue-50 text-blue-700' },
  EVENT: { label: 'Sự kiện & Họp PH', badgeClass: 'bg-indigo-50 text-indigo-700' },
  ATTENDANCE: { label: 'Chuyên cần', badgeClass: 'bg-emerald-50 text-emerald-700' },
  URGENT: { label: 'Khẩn cấp', badgeClass: 'bg-rose-100 text-rose-700' },
};

export default function AdminNotificationsPage() {
  const [items, setItems] = useState<SentNotificationItem[]>([]);
  const [recipients, setRecipients] = useState<RecipientsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [scope, setScope] = useState<TargetScope>('ALL_SCHOOL');
  const [grade, setGrade] = useState<number>(1);
  const [classId, setClassId] = useState<string>('');
  const [userId, setUserId] = useState<string>('');
  const [category, setCategory] = useState<Category>('GENERAL');
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [requireAcknowledge, setRequireAcknowledge] = useState<boolean>(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [filterScope, setFilterScope] = useState<string>('ALL');
  const [receiptsModal, setReceiptsModal] = useState<NotificationReceipts | null>(null);
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sentRes, recRes] = await Promise.all([
        apiJson<{ items: SentNotificationItem[] }>('/notifications/sent?limit=50'),
        apiJson<RecipientsSummary>('/notifications/recipients'),
      ]);
      setItems(sentRes?.items ?? []);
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

  const targetSummary = useMemo(() => {
    if (!recipients) return 'Đang tải...';
    if (scope === 'ALL_SCHOOL') {
      return `Toàn trường (${recipients.totalSchoolRecipients} tài khoản trong DB)`;
    }
    if (scope === 'GRADE') {
      const count = recipients.gradeCounts[grade] ?? 0;
      return `Khối ${grade} (${count} người nhận)`;
    }
    if (scope === 'CLASS') {
      const cls = recipients.classes.find((c) => c.id === classId);
      return cls ? `Lớp ${cls.name} (${cls.recipientCount} PH & HS)` : 'Chưa chọn lớp';
    }
    const u = recipients.users.find((x) => x.id === userId);
    return u ? `Cá nhân: ${u.label}` : 'Chưa chọn người nhận';
  }, [recipients, scope, grade, classId, userId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setBanner({ type: 'err', text: 'Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo.' });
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
          category: priority === 'URGENT' ? 'URGENT' : category,
          priority,
          targetScope: scope,
          targetGrade: scope === 'GRADE' ? Number(grade) : undefined,
          targetClassId: scope === 'CLASS' ? classId : undefined,
          targetUserId: scope === 'USER' ? userId : undefined,
          requireAcknowledge,
        }),
      });
      setTitle('');
      setContent('');
      setPriority('NORMAL');
      setRequireAcknowledge(false);
      setBanner({
        type: 'ok',
        text: `Đã lưu thông báo vào PostgreSQL & phát realtime qua BullMQ/WebSocket tới ${targetSummary}!`,
      });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSending(false);
    }
  };

  const filteredItems = useMemo(() => {
    if (filterScope === 'ALL') return items;
    return items.filter((i) => i.targetScope === filterScope);
  }, [items, filterScope]);

  const openReceipts = async (notificationId: string) => {
    try {
      const data = await apiJson<NotificationReceipts>(`/notifications/${notificationId}/receipts`);
      setReceiptsModal(data);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleRemind = async (notificationId: string) => {
    setRemindingId(notificationId);
    try {
      const res = await apiJson<{ remindedCount: number }>(
        `/notifications/${notificationId}/remind`,
        { method: 'POST' },
      );
      setBanner({
        type: 'ok',
        text: `Đã gửi thông báo nhắc lại tới ${res.remindedCount} phụ huynh chưa xác nhận!`,
      });
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setRemindingId(null);
    }
  };

  const formatTargetLabel = (item: SentNotificationItem) => {
    if (item.targetScope === 'ALL_SCHOOL') return 'Toàn trường';
    if (item.targetScope === 'GRADE') return `Khối ${item.targetGrade}`;
    if (item.targetScope === 'CLASS') return `Lớp ${item.targetClassName || ''}`;
    return `Cá nhân: ${item.targetUserName || ''}`;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-blue-600" />
            Trung tâm Thông báo đẩy (Broadcast)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Phát thông báo thật qua PostgreSQL, BullMQ &amp; Socket.io tới Toàn trường, Khối, Lớp hoặc Cá nhân.
          </p>
        </div>

        <div className="px-4 py-2 rounded-xl bg-white border border-slate-200/80 shadow-xs text-right">
          <div className="text-[11px] font-semibold text-slate-500 uppercase">Đã phát hành</div>
          <div className="text-lg font-extrabold text-slate-900">{items.length} thông báo</div>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Composer Form */}
        <form
          onSubmit={handleSend}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Soạn thông báo mới</h2>
            <span className="inline-flex items-center whitespace-nowrap text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
              BullMQ + WebSocket
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Phạm vi người nhận
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'ALL_SCHOOL' as TargetScope, label: 'Toàn trường', desc: 'Tất cả GV, PH & HS' },
                { value: 'GRADE' as TargetScope, label: 'Theo Khối', desc: 'Chọn Khối 1 – 5' },
                { value: 'CLASS' as TargetScope, label: 'Theo Lớp', desc: 'Phụ huynh & HS 1 lớp' },
                { value: 'USER' as TargetScope, label: 'Cá nhân', desc: 'Gửi riêng 1 tài khoản' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setScope(opt.value)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    scope === opt.value
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {scope === 'GRADE' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn Khối lớp</label>
              <select
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              >
                {[1, 2, 3, 4, 5].map((g) => (
                  <option key={g} value={g}>
                    Khối {g} ({recipients?.gradeCounts?.[g] ?? 0} tài khoản)
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === 'CLASS' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chọn Lớp học (từ CSDL)
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              >
                {recipients?.classes?.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp {c.name}
                    {c.homeroomTeacherName ? ` (GVCN ${c.homeroomTeacherName})` : ''} · {c.studentCount} HS
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === 'USER' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chọn Người nhận (từ CSDL)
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              >
                <option value="GENERAL">Thông báo chung</option>
                <option value="ACADEMIC">Học tập &amp; Thi cử</option>
                <option value="EVENT">Sự kiện &amp; Họp PH</option>
                <option value="URGENT">Khẩn cấp</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mức độ ưu tiên
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              >
                <option value="NORMAL">Bình thường</option>
                <option value="URGENT">Khẩn cấp (Ghi Audit)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Thông báo nghỉ học phòng tránh bão..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nội dung chi tiết
            </label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung thông báo gửi tới Phụ huynh, Học sinh và Giáo viên..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={requireAcknowledge}
              onChange={(e) => setRequireAcknowledge(e.target.checked)}
              className="mt-0.5 rounded border-amber-400 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs text-amber-950 leading-snug">
              <strong>Yêu cầu Phụ huynh bấm &quot;Đã đọc và xác nhận&quot;</strong>
              <span className="block text-[11px] text-amber-800 mt-0.5">
                Nhà trường theo dõi được phụ huynh nào chưa xác nhận để gửi nhắc lại 1-chạm.
              </span>
            </span>
          </label>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
            <span className="text-slate-600 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Đối tượng nhận:
            </span>
            <span className="font-bold text-slate-900">{targetSummary}</span>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Phát thông báo ngay</span>
          </button>
        </form>

        {/* Sent History */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Lịch sử thông báo đã phát</h2>
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterScope}
                onChange={(e) => setFilterScope(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">Tất cả phạm vi</option>
                <option value="ALL_SCHOOL">Toàn trường</option>
                <option value="GRADE">Theo Khối</option>
                <option value="CLASS">Theo Lớp</option>
                <option value="USER">Cá nhân</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>Đang tải lịch sử thông báo từ PostgreSQL...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Chưa có thông báo nào được phát hành trong phạm vi này.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const cat = CATEGORY_META[item.category] ?? CATEGORY_META.GENERAL;
                return (
                  <div key={item.id} className="p-5 hover:bg-slate-50/70 transition space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.priority === 'URGENT' && (
                          <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            KHẨN CẤP
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-bold ${cat.badgeClass}`}
                        >
                          {cat.label}
                        </span>
                        {item.requireAcknowledge && (
                          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                            Yêu cầu xác nhận
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-slate-500">
                          → {formatTargetLabel(item)}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.content}</p>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>Người gửi: {item.senderName}</span>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <Eye className="w-3.5 h-3.5" />
                          Đọc: {item.readCount}
                          {item.requireAcknowledge
                            ? ` · Xác nhận: ${item.acknowledgedCount ?? 0}`
                            : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => openReceipts(item.id)}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold"
                        >
                          Xem ai chưa xác nhận
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {receiptsModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setReceiptsModal(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{receiptsModal.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tổng {receiptsModal.totalRecipients} phụ huynh · Đã xác nhận:{' '}
                  <strong className="text-emerald-700">{receiptsModal.acknowledgedCount}</strong> · Chưa xác nhận:{' '}
                  <strong className="text-amber-700">{receiptsModal.pendingCount}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {receiptsModal.pendingCount > 0 && (
                  <button
                    type="button"
                    disabled={remindingId === receiptsModal.notificationId}
                    onClick={() => handleRemind(receiptsModal.notificationId)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
                  >
                    {remindingId === receiptsModal.notificationId
                      ? 'Đang gửi...'
                      : `Nhắc lại ${receiptsModal.pendingCount} PH`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptsModal(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2 py-1"
                >
                  Đóng
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold text-amber-800 mb-2">
                  Chưa xác nhận ({receiptsModal.pending.length})
                </h4>
                <div className="space-y-1.5 text-xs">
                  {receiptsModal.pending.map((p) => (
                    <div
                      key={p.userId}
                      className="rounded-lg bg-amber-50 border border-amber-200 p-2.5"
                    >
                      <div className="font-semibold text-slate-900">
                        {p.fullName} ({p.phone})
                      </div>
                      <div className="text-slate-600">{p.studentNames || 'Phụ huynh'}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-emerald-800 mb-2">
                  Đã đọc và xác nhận ({receiptsModal.acknowledged.length})
                </h4>
                <div className="space-y-1.5 text-xs">
                  {receiptsModal.acknowledged.map((a) => (
                    <div
                      key={a.userId}
                      className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5"
                    >
                      <div className="font-semibold text-slate-900">
                        {a.fullName} ({a.phone})
                      </div>
                      <div className="text-slate-600">{a.studentNames || 'Phụ huynh'}</div>
                      <div className="text-[11px] text-emerald-700 mt-0.5">
                        ✓ {new Date(a.acknowledgedAt).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
