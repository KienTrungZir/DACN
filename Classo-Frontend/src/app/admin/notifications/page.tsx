'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Eye,
  Filter,
  Megaphone,
  Send,
  Users,
} from 'lucide-react';
import {
  appendDemoAuditLog,
  DemoNotification,
  DemoNotificationCategory,
  DemoNotificationPriority,
  DemoNotificationScope,
  loadDemoNotifications,
  pushDemoNotification,
} from '@/lib/demo-sync';

const SCOPE_OPTIONS: Array<{
  value: DemoNotificationScope;
  label: string;
  desc: string;
  estRecipients: number;
}> = [
  { value: 'ALL_SCHOOL', label: 'Toàn trường', desc: 'Tất cả GV, PH & HS', estRecipients: 1240 },
  { value: 'GRADE', label: 'Theo Khối', desc: 'Chọn Khối 10 / 11 / 12', estRecipients: 420 },
  { value: 'CLASS', label: 'Theo Lớp', desc: 'Phụ huynh & HS 1 lớp', estRecipients: 42 },
  { value: 'USER', label: 'Cá nhân', desc: 'Gửi riêng 1 tài khoản', estRecipients: 1 },
];

const CATEGORY_META: Record<
  DemoNotificationCategory,
  { label: string; badgeClass: string }
> = {
  GENERAL: { label: 'Thông báo chung', badgeClass: 'bg-slate-100 text-slate-700' },
  ACADEMIC: { label: 'Học tập & Thi cử', badgeClass: 'bg-blue-50 text-blue-700' },
  EVENT: { label: 'Sự kiện & Họp PH', badgeClass: 'bg-indigo-50 text-indigo-700' },
  ATTENDANCE: { label: 'Chuyên cần', badgeClass: 'bg-emerald-50 text-emerald-700' },
  URGENT: { label: 'Khẩn cấp', badgeClass: 'bg-rose-100 text-rose-700' },
};

export default function AdminNotificationsPage() {
  const [items, setItems] = useState<DemoNotification[]>([]);
  const [scope, setScope] = useState<DemoNotificationScope>('ALL_SCHOOL');
  const [grade, setGrade] = useState<number>(10);
  const [className, setClassName] = useState<string>('10A1');
  const [recipientUser, setRecipientUser] = useState<string>('PH Trần Văn B (con Trần Văn C - 10A1)');
  const [category, setCategory] = useState<DemoNotificationCategory>('GENERAL');
  const [priority, setPriority] = useState<DemoNotificationPriority>('NORMAL');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [filterScope, setFilterScope] = useState<string>('ALL');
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

  const targetSummary = useMemo(() => {
    if (scope === 'ALL_SCHOOL') return { label: 'Toàn trường (1.240 người nhận)', total: 1240 };
    if (scope === 'GRADE') return { label: `Khối ${grade} (420 người nhận)`, total: 420 };
    if (scope === 'CLASS') return { label: `Lớp ${className} (42 HS & PH)`, total: 42 };
    return { label: `Cá nhân: ${recipientUser}`, total: 1 };
  }, [scope, grade, className, recipientUser]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo.');
      return;
    }

    const created = pushDemoNotification({
      title: title.trim(),
      content: content.trim(),
      category: priority === 'URGENT' ? 'URGENT' : category,
      priority,
      targetScope: scope,
      targetLabel: targetSummary.label,
      senderName: 'Ban Giám Hiệu — THPT Chu Văn An',
      senderRole: 'SCHOOL_ADMIN',
      totalRecipients: targetSummary.total,
    });

    if (scope === 'ALL_SCHOOL' || priority === 'URGENT') {
      appendDemoAuditLog({
        action: 'SEND_NOTIFICATION',
        actorName: 'Hiệu trưởng Nguyễn Minh',
        actorRole: 'SCHOOL_ADMIN',
        entity: `Notification · ${targetSummary.label}`,
        oldSummary: '—',
        newSummary: created.title,
        reason: priority === 'URGENT' ? 'Thông báo khẩn cấp' : 'Phát thông báo toàn trường',
      });
    }

    setTitle('');
    setContent('');
    setPriority('NORMAL');
    showToast(`Đã đẩy thông báo realtime tới ${targetSummary.label}!`);
  };

  const filteredItems = useMemo(() => {
    if (filterScope === 'ALL') return items;
    return items.filter((i) => i.targetScope === filterScope);
  }, [items, filterScope]);

  const avgReadRate = useMemo(() => {
    if (items.length === 0) return 0;
    const sum = items.reduce(
      (acc, i) => acc + (i.totalRecipients > 0 ? (i.readCount / i.totalRecipients) * 100 : 0),
      0,
    );
    return Math.round(sum / items.length);
  }, [items]);

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-blue-600" />
            Trung tâm Thông báo đẩy (Broadcast)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gửi thông báo tức thời qua BullMQ &amp; WebSocket tới Toàn trường, Khối, Lớp hoặc Cá nhân.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200/80 shadow-xs text-right">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Tỷ lệ đọc TB</div>
            <div className="text-lg font-extrabold text-emerald-600">{avgReadRate}%</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200/80 shadow-xs text-right">
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Đã phát hành</div>
            <div className="text-lg font-extrabold text-slate-900">{items.length} tin</div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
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
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
              Realtime Push
            </span>
          </div>

          {/* Scope selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Phạm vi người nhận
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SCOPE_OPTIONS.map((opt) => (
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

          {/* Conditional Target Picker */}
          {scope === 'GRADE' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn Khối lớp</label>
              <select
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value={10}>Khối 10 (10A1, 10A2, 10A3...)</option>
                <option value={11}>Khối 11 (11A1, 11A2...)</option>
                <option value={12}>Khối 12 (12A1, 12A2...)</option>
              </select>
            </div>
          )}

          {scope === 'CLASS' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn Lớp học</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="10A1">Lớp 10A1 (GVCN Nguyễn Văn A)</option>
                <option value="10A2">Lớp 10A2 (GVCN Trần Thị Hoa)</option>
                <option value="10A3">Lớp 10A3</option>
                <option value="11A1">Lớp 11A1</option>
              </select>
            </div>
          )}

          {scope === 'USER' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn Người nhận</label>
              <select
                value={recipientUser}
                onChange={(e) => setRecipientUser(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="PH Trần Văn B (con Trần Văn C - 10A1)">
                  PH Trần Văn B (con Trần Văn C - 10A1)
                </option>
                <option value="GVCN Nguyễn Văn A (Lớp 10A1)">GVCN Nguyễn Văn A (Lớp 10A1)</option>
                <option value="PH Lê Thị Minh (con Lê Hoàng Nam - 10A1)">
                  PH Lê Thị Minh (con Lê Hoàng Nam - 10A1)
                </option>
              </select>
            </div>
          )}

          {/* Category & Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DemoNotificationCategory)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="GENERAL">Thông báo chung</option>
                <option value="ACADEMIC">Học tập &amp; Thi cử</option>
                <option value="EVENT">Sự kiện &amp; Họp PH</option>
                <option value="URGENT">Khẩn cấp</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mức độ ưu tiên</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as DemoNotificationPriority)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="NORMAL">Bình thường</option>
                <option value="URGENT">Khẩn cấp (Ghim &amp; Audit)</option>
              </select>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tiêu đề</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Thông báo nghỉ học phòng tránh bão..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nội dung chi tiết</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung thông báo gửi tới Phụ huynh, Học sinh và Giáo viên..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
            <span className="text-slate-600 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              Đối tượng nhận:
            </span>
            <span className="font-bold text-slate-900">{targetSummary.label}</span>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm"
          >
            <Send className="w-4 h-4" />
            Phát thông báo ngay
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

          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => {
              const cat = CATEGORY_META[item.category] ?? CATEGORY_META.GENERAL;
              const pct =
                item.totalRecipients > 0
                  ? Math.round((item.readCount / item.totalRecipients) * 100)
                  : 0;
              return (
                <div key={item.id} className="p-5 hover:bg-slate-50/70 transition space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.priority === 'URGENT' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          KHẨN CẤP
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${cat.badgeClass}`}>
                        {cat.label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        → {item.targetLabel}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400">{item.createdAt}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.content}</p>

                  <div className="pt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>Người gửi: {item.senderName}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <Eye className="w-3.5 h-3.5" />
                      Đã đọc {item.readCount}/{item.totalRecipients} ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
