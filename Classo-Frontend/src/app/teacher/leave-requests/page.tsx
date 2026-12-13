'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Paperclip,
  Phone,
  XCircle,
} from 'lucide-react';
import {
  DemoLeaveRequest,
  LeaveStatus,
  loadDemoLeaves,
  saveDemoLeaves,
  syncApprovedLeaveToAttendance,
} from '@/lib/demo-sync';

export default function TeacherLeaveRequestsPage() {
  const [requests, setRequests] = useState<DemoLeaveRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState<'ALL' | LeaveStatus>('PENDING');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    setRequests(loadDemoLeaves());
  }, []);

  const handleApprove = (item: DemoLeaveRequest) => {
    const updated = requests.map((r) =>
      r.id === item.id
        ? {
            ...r,
            status: 'APPROVED' as LeaveStatus,
            reviewNote: 'Đã phê duyệt & tự động ghi nhận Vắng phép vào Điểm danh.',
          }
        : r,
    );
    setRequests(updated);
    saveDemoLeaves(updated);
    syncApprovedLeaveToAttendance(item);
    setToastMsg(
      `Đã duyệt đơn của ${item.studentName} (${item.className}) và tự động đồng bộ trạng thái Vắng phép sang Bảng điểm danh!`,
    );
  };

  const handleReject = (item: DemoLeaveRequest) => {
    if (!rejectNote.trim()) return;
    const updated = requests.map((r) =>
      r.id === item.id
        ? { ...r, status: 'REJECTED' as LeaveStatus, reviewNote: rejectNote.trim() }
        : r,
    );
    setRequests(updated);
    saveDemoLeaves(updated);
    setRejectingId(null);
    setRejectNote('');
    setToastMsg(`Đã từ chối đơn của ${item.studentName} và gửi phản hồi tới phụ huynh.`);
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  const displayed = requests.filter((r) =>
    filterStatus === 'ALL' ? true : r.status === filterStatus,
  );

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Hộp Thư Duyệt Đơn Xin Nghỉ Học
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Khi GVCN duyệt đơn, hệ thống tự động đồng bộ trạng thái &ldquo;Vắng có phép&rdquo; vào sổ điểm danh ngày tương ứng.
          </p>
        </div>
      </div>

      {toastMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-medium">{toastMsg}</span>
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
      <div className="space-y-4">
        {displayed.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400 text-sm">
            Không có đơn xin nghỉ nào trong mục này.
          </div>
        ) : (
          displayed.map((item) => (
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
                      <span>Phụ huynh: {item.parentName}</span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {item.parentPhone}
                      </span>
                      <span className="text-slate-400">Gửi lúc {item.createdAt}</span>
                    </div>
                  </div>
                </div>

                <div>
                  {item.status === 'PENDING' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold">
                      <Clock className="w-3.5 h-3.5" /> Chờ duyệt
                    </span>
                  ) : item.status === 'APPROVED' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã duyệt · Đã đồng bộ Điểm danh
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold">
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
                    {item.attachments.map((file, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs text-blue-600 font-medium"
                      >
                        <Paperclip className="w-3 h-3" /> {file}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {item.reviewNote && item.status !== 'PENDING' && (
                <div className="text-xs text-slate-600 italic">
                  Phản hồi của GVCN: &ldquo;{item.reviewNote}&rdquo;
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
                        className="flex-1 px-3 py-2 border border-rose-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => handleReject(item)}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold"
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
                        onClick={() => handleApprove(item)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        <span>Duyệt đơn &amp; Đồng bộ Điểm danh</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
