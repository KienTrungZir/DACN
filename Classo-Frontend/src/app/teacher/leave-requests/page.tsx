'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  Loader2,
  Paperclip,
  Phone,
  XCircle,
} from 'lucide-react';
import { apiJson } from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';

type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface LeaveInboxItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  className: string;
  parent: {
    fullName: string;
    phone: string;
    relationship: string;
  } | null;
  fromDate: string;
  toDate: string;
  reason: string;
  attachments: string[];
  status: LeaveStatus;
  reviewNote: string | null;
  reviewedByName: string | null;
  createdAt: string;
}

export default function TeacherLeaveRequestsPage() {
  const [requests, setRequests] = useState<LeaveInboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'ALL' | LeaveStatus>('PENDING');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [previewAttachment, setPreviewAttachment] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiJson<{ pendingCount: number; items: LeaveInboxItem[] }>(
        '/leave-requests/inbox',
      );
      setRequests(res?.items ?? []);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();
    const socket = connectRealtimeSocket();
    socket?.on('leave:submitted', () => {
      void loadInbox();
    });
    return () => {
      socket?.disconnect();
    };
  }, [loadInbox]);

  const handleReview = async (
    item: LeaveInboxItem,
    status: 'APPROVED' | 'REJECTED',
    note?: string,
  ) => {
    setReviewingId(item.id);
    setBanner(null);
    try {
      await apiJson(`/leave-requests/${item.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          reviewNote:
            note?.trim() ||
            (status === 'APPROVED'
              ? 'Đã phê duyệt & tự động ghi nhận Vắng phép vào Điểm danh.'
              : 'Từ chối đơn xin nghỉ học.'),
        }),
      });
      setRejectingId(null);
      setRejectNote('');
      setBanner({
        type: 'ok',
        text:
          status === 'APPROVED'
            ? `Đã phê duyệt đơn của ${item.studentName} (${item.className}) — tự động đồng bộ Vắng phép vào PostgreSQL & ghi Audit Log!`
            : `Đã từ chối đơn của ${item.studentName} và phát thông báo realtime tới phụ huynh.`,
      });
      window.dispatchEvent(new Event('classo:leaves-updated'));
      await loadInbox();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setReviewingId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  const displayed = requests.filter((r) =>
    filterStatus === 'ALL' ? true : r.status === filterStatus,
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Hộp Thư Duyệt Đơn Xin Nghỉ Học
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Truy vấn trực tiếp từ bảng <code>leave_requests</code>. Khi duyệt đơn, Backend tự động tạo bản ghi{' '}
          <code>EXCUSED_ABSENCE</code> trong bảng <code>attendance_records</code> và ghi <code>audit_logs</code>.
        </p>
      </div>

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
          <span className="font-medium">{banner.text}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200/80 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus('PENDING')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 ${
            filterStatus === 'PENDING'
              ? 'bg-amber-500 text-white'
              : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Chờ duyệt ({pendingCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('APPROVED')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            filterStatus === 'APPROVED'
              ? 'bg-emerald-600 text-white'
              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          }`}
        >
          Đã duyệt ({approvedCount})
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('REJECTED')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            filterStatus === 'REJECTED'
              ? 'bg-rose-600 text-white'
              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
          }`}
        >
          Từ chối ({rejectedCount})
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('ALL')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            filterStatus === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
          }`}
        >
          Tất cả ({requests.length})
        </button>
      </div>

      {/* Request Cards */}
      {loading ? (
        <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Đang tải đơn xin nghỉ từ PostgreSQL...</span>
        </div>
      ) : displayed.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400 text-sm">
          Không có đơn xin nghỉ nào trong mục này.
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((item) => (
            <div
              key={item.id}
              className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center border border-blue-100">
                    {item.studentName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 text-base">{item.studentName}</span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-xs font-bold">
                        Lớp {item.className}
                      </span>
                      <span className="text-xs font-mono text-slate-400">{item.studentCode}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                      {item.parent && (
                        <>
                          <span>
                            Phụ huynh: {item.parent.fullName} ({item.parent.relationship})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" /> {item.parent.phone}
                          </span>
                        </>
                      )}
                      <span className="text-slate-400">
                        Gửi lúc {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  {item.status === 'PENDING' ? (
                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" /> Chờ duyệt
                    </span>
                  ) : item.status === 'APPROVED' ? (
                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt · Đã đồng bộ Điểm danh
                    </span>
                  ) : (
                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
                      <XCircle className="w-3.5 h-3.5" /> Đã từ chối
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>
                    Thời gian xin nghỉ: {item.fromDate}
                    {item.toDate !== item.fromDate ? ` → ${item.toDate}` : ' (1 ngày)'}
                  </span>
                </div>
                <p className="text-sm text-slate-800">{item.reason}</p>
                {item.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.attachments.map((att, i) => {
                      const isDataUrl = att.startsWith('data:') || att.startsWith('http');
                      return isDataUrl ? (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPreviewAttachment(att)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-blue-200 hover:bg-blue-50 text-xs text-blue-600 font-semibold"
                        >
                          <Paperclip className="w-3 h-3" />
                          <span>Xem minh chứng #{i + 1}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      ) : (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-slate-600 font-medium"
                        >
                          <Paperclip className="w-3 h-3" /> {att}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {item.reviewNote && item.status !== 'PENDING' && (
                <div className="text-xs text-slate-600 italic">
                  Phản hồi {item.reviewedByName ? `(${item.reviewedByName})` : 'GVCN'}: &ldquo;
                  {item.reviewNote}&rdquo;
                </div>
              )}

              {item.status === 'PENDING' && (
                <div className="pt-1 flex flex-wrap items-center justify-end gap-2.5">
                  {rejectingId === item.id ? (
                    <div className="w-full flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Nhập lý do từ chối gửi phụ huynh..."
                        value={rejectNote}
                        onChange={(e) => setRejectNote(e.target.value)}
                        className="flex-1 px-3 py-2 border border-rose-200 rounded-xl text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!rejectNote.trim() || reviewingId === item.id}
                        onClick={() => handleReview(item, 'REJECTED', rejectNote)}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold"
                      >
                        Xác nhận từ chối
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingId(null)}
                        className="px-3 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={reviewingId === item.id}
                        onClick={() => {
                          setRejectingId(item.id);
                          setRejectNote('');
                        }}
                        className="px-4 py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold transition"
                      >
                        Từ chối
                      </button>
                      <button
                        type="button"
                        disabled={reviewingId === item.id}
                        onClick={() => handleReview(item, 'APPROVED')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                      >
                        {reviewingId === item.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <FileCheck2 className="w-4 h-4" />
                        )}
                        <span>Duyệt đơn &amp; Đồng bộ Điểm danh</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Preview Attachment Modal */}
      {previewAttachment && (
        <div
          onClick={() => setPreviewAttachment(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl p-4 max-w-xl w-full space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">Tệp minh chứng đính kèm</span>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Đóng
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewAttachment}
              alt="Minh chứng xin nghỉ"
              className="max-h-[70vh] mx-auto rounded-xl border border-slate-200 object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
