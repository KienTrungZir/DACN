'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Paperclip,
  Send,
  XCircle,
} from 'lucide-react';
import {
  DemoLeaveRequest,
  loadDemoLeaves,
  saveDemoLeaves,
} from '@/lib/demo-sync';

const QUICK_REASONS = [
  'Con bị sốt / cảm cúm, gia đình xin nghỉ theo dõi tại nhà.',
  'Con đi khám bệnh theo lịch hẹn bác sĩ.',
  'Gia đình có việc riêng đột xuất, xin phép cho con nghỉ.',
];

export default function ParentLeaveRequestsPage() {
  const [fromDate, setFromDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [history, setHistory] = useState<DemoLeaveRequest[]>([]);
  const [submittedBanner, setSubmittedBanner] = useState(false);

  useEffect(() => {
    const all = loadDemoLeaves();
    setHistory(all.filter((i) => i.studentCode === 'HS2026-001'));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;

    const newReq: DemoLeaveRequest = {
      id: `lr-${Date.now()}`,
      studentCode: 'HS2026-001',
      studentName: 'Trần Văn C',
      className: '10A1',
      parentName: 'Trần Văn B',
      parentPhone: '0900000004',
      fromDate,
      toDate: toDate < fromDate ? fromDate : toDate,
      reason: reason.trim(),
      attachments: attachmentName ? [attachmentName] : [],
      status: 'PENDING',
      reviewNote: '',
      createdAt: `${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · Hôm nay`,
    };

    const all = [newReq, ...loadDemoLeaves()];
    saveDemoLeaves(all);
    setHistory(all.filter((i) => i.studentCode === 'HS2026-001'));
    setReason('');
    setAttachmentName('');
    setSubmittedBanner(true);
  };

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
            <Link
              href="/teacher/leave-requests"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300"
            >
              Mở Hộp thư GVCN duyệt đơn
            </Link>
          </div>
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-amber-400" />
            <h1 className="text-2xl font-bold">Đơn Xin Phép Nghỉ Học Trực Tuyến</h1>
          </div>
          <p className="text-xs text-slate-300">
            Học sinh: <strong>Trần Văn C</strong> · Lớp <strong>10A1</strong> · GVCN: Thầy Nguyễn Văn A
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-6">
        {submittedBanner && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Đã gửi đơn xin nghỉ tới <strong>GVCN Nguyễn Văn A</strong>! Bạn có thể bấm &ldquo;Mở Hộp thư GVCN duyệt đơn&rdquo; ở góc trên để test phê duyệt.
            </span>
          </div>
        )}

        {/* Submit Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Tạo đơn xin nghỉ mới</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nghỉ từ ngày</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Đến hết ngày</label>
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
              Đính kèm ảnh giấy khám bệnh / đơn viết tay (tùy chọn)
            </label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 border border-dashed border-slate-300 rounded-xl text-xs font-medium text-slate-600 hover:border-blue-400 cursor-pointer">
              <Paperclip className="w-4 h-4 text-blue-600" />
              <span>{attachmentName || 'Chọn ảnh minh chứng (.jpg, .png, .pdf)'}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <Send className="w-4 h-4" />
            <span>Gửi Đơn Xin Nghỉ Học</span>
          </button>
        </form>

        {/* History List */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 font-bold text-sm text-slate-900">
            Lịch sử đơn đã gửi ({history.length})
          </div>
          <div className="divide-y divide-slate-100">
            {history.map((item) => (
              <div key={item.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900">
                    Ngày nghỉ: {item.fromDate}
                    {item.toDate !== item.fromDate ? ` → ${item.toDate}` : ''}
                  </div>
                  {item.status === 'PENDING' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">
                      <Clock className="w-3.5 h-3.5" /> Đang chờ GVCN duyệt
                    </span>
                  ) : item.status === 'APPROVED' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt · Đã ghi nhận Vắng phép
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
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
        </div>
      </div>
    </div>
  );
}
