'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  Paperclip,
  Send,
  XCircle,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  switchSeededRoleSession,
} from '@/lib/api';

interface ChildOption {
  id: string;
  studentCode: string;
  fullName: string;
  currentClass?: {
    id: string;
    name: string;
    homeroomTeacher?: { user: { fullName: string } } | null;
  } | null;
}

interface LeaveHistoryItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  className: string;
  fromDate: string;
  toDate: string;
  reason: string;
  attachments: string[];
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewNote: string | null;
  reviewedByName: string | null;
  createdAt: string;
}

const QUICK_REASONS = [
  'Con bị sốt / cảm cúm, gia đình xin nghỉ theo dõi tại nhà.',
  'Con đi khám bệnh theo lịch hẹn bác sĩ.',
  'Gia đình có việc riêng đột xuất, xin phép cho con nghỉ.',
];

export default function ParentLeaveRequestsPage() {
  const router = useRouter();
  const [children, setChildren] = useState<ChildOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [attachmentLabel, setAttachmentLabel] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<LeaveHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent/leave-requests');
      return;
    }
    setLoading(true);
    try {
      let me = await fetchCurrentProfile();
      if (me.currentRole !== 'PARENT') {
        await switchSeededRoleSession('PARENT');
        me = await fetchCurrentProfile();
      }
      const kids = me.children ?? [];
      setChildren(kids);
      if (kids.length > 0 && !selectedStudentId) {
        setSelectedStudentId(kids[0].id);
      }

      const list = await apiJson<LeaveHistoryItem[]>('/leave-requests/my-children');
      setHistory(list);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [router, selectedStudentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setAttachmentLabel('');
      setAttachmentDataUrl(null);
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setBanner({ type: 'err', text: 'Ảnh minh chứng vui lòng nhỏ hơn 1.5MB.' });
      return;
    }
    setAttachmentLabel(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !reason.trim()) return;

    setSubmitting(true);
    setBanner(null);
    try {
      await apiJson('/leave-requests', {
        method: 'POST',
        body: JSON.stringify({
          studentId: selectedStudentId,
          fromDate,
          toDate: toDate < fromDate ? fromDate : toDate,
          reason: reason.trim(),
          attachments: attachmentDataUrl ? [attachmentDataUrl] : [],
        }),
      });

      setReason('');
      setAttachmentLabel('');
      setAttachmentDataUrl(null);
      setBanner({
        type: 'ok',
        text: 'Đã lưu đơn xin nghỉ học vào PostgreSQL & thông báo realtime tới Giáo viên chủ nhiệm!',
      });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const activeChild = children.find((c) => c.id === selectedStudentId) ?? children[0];
  const homeroomName = activeChild?.currentClass?.homeroomTeacher?.user?.fullName;

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="flex items-center justify-between">
            <Link
              href="/parent"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại Trang chủ Phụ huynh</span>
            </Link>
          </div>
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-amber-400" />
            <h1 className="text-2xl font-bold">Đơn Xin Phép Nghỉ Học Trực Tuyến</h1>
          </div>
          {activeChild && (
            <p className="text-xs text-slate-300">
              Học sinh: <strong>{activeChild.fullName}</strong> ({activeChild.studentCode}) · Lớp{' '}
              <strong>{activeChild.currentClass?.name || '—'}</strong>
              {homeroomName ? ` · GVCN: ${homeroomName}` : ''}
            </p>
          )}
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-6">
        {banner && (
          <div
            className={`p-4 rounded-2xl border text-sm flex items-center gap-3 ${
              banner.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {banner.type === 'ok' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Submit Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Tạo đơn xin nghỉ mới</h2>

          {children.length > 1 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn con</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.currentClass?.name || c.studentCode})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nghỉ từ ngày
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Đến hết ngày
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="date"
                  required
                  value={toDate}
                  min={fromDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chọn nhanh lý do phổ biến
            </label>
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((qr, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setReason(qr)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-medium text-slate-700 transition"
                >
                  {qr.slice(0, 32)}...
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lý do chi tiết <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="Nhập lý do xin nghỉ học để gửi Giáo viên chủ nhiệm..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Đính kèm ảnh giấy khám bệnh / đơn viết tay (lưu trực tiếp lên CSDL cho GVCN xem)
            </label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 border border-dashed border-slate-300 rounded-xl text-xs font-medium text-slate-600 hover:border-blue-400 cursor-pointer">
              <Paperclip className="w-4 h-4 text-blue-600" />
              <span>{attachmentLabel || 'Chọn ảnh minh chứng (.jpg, .png <= 1.5MB)'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedStudentId}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Gửi Đơn Xin Nghỉ Học</span>
          </button>
        </form>

        {/* History List */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 font-bold text-sm text-slate-900">
            Lịch sử đơn đã gửi trong PostgreSQL ({history.length})
          </div>
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>Đang tải lịch sử đơn...</span>
            </div>
          ) : history.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Gia đình chưa gửi đơn xin nghỉ học nào.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {history.map((item) => (
                <div key={item.id} className="p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-slate-900">
                      {item.studentName} · Ngày nghỉ: {item.fromDate}
                      {item.toDate !== item.fromDate ? ` → ${item.toDate}` : ''}
                    </div>
                    {item.status === 'PENDING' ? (
                      <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">
                        <Clock className="w-3.5 h-3.5" /> Đang chờ GVCN duyệt
                      </span>
                    ) : item.status === 'APPROVED' ? (
                      <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt · Đã ghi nhận Vắng phép
                      </span>
                    ) : (
                      <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
                        <XCircle className="w-3.5 h-3.5" /> Từ chối
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700">{item.reason}</p>
                  {item.reviewNote && (
                    <p className="text-xs text-emerald-700 font-medium">
                      Phản hồi GVCN: &ldquo;{item.reviewNote}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
