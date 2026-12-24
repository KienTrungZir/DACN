'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pill,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { apiJson, fetchCurrentProfile } from '@/lib/api';

interface InboxMedication {
  id: string;
  studentName: string;
  className: string;
  parentName: string | null;
  parentPhone: string | null;
  medicineName: string;
  dosage: string;
  scheduleTimes: string[];
  startDate: string;
  endDate: string;
  prescriptionImageUrl: string;
  allergyNotes: string | null;
  status: string;
  nurseNote: string | null;
  logs: Array<{
    id: string;
    administeredDate: string;
    timeSlot: string;
    status: string;
    administeredBy: string;
    administeredAt: string;
  }>;
}

export default function TeacherMedicationsPage() {
  const [items, setItems] = useState<InboxMedication[]>([]);
  const [role, setRole] = useState<string>('');
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [me, list] = await Promise.all([
        fetchCurrentProfile(),
        apiJson<InboxMedication[]>('/medications/inbox'),
      ]);
      setRole(me.currentRole);
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const canReview = role === 'SCHOOL_NURSE' || role === 'SCHOOL_ADMIN' || role === 'SUPER_ADMIN';

  const handleReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setError(null);
    setMsg(null);
    try {
      await apiJson(`/medications/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          nurseNote:
            status === 'APPROVED'
              ? 'Y tế trường đã đối chiếu đơn thuốc bác sĩ, đủ điều kiện cho học sinh uống.'
              : 'Đơn thuốc chưa rõ liều dùng, vui lòng bổ sung.',
        }),
      });
      setMsg(`Đã ${status === 'APPROVED' ? 'phê duyệt' : 'từ chối'} phiếu dặn thuốc.`);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAdminister = async (item: InboxMedication, timeSlot: string) => {
    setError(null);
    setMsg(null);
    try {
      await apiJson(`/medications/${item.id}/logs`, {
        method: 'POST',
        body: JSON.stringify({
          administeredDate: new Date().toISOString().slice(0, 10),
          timeSlot,
          status: 'GIVEN',
          note: 'Học sinh đã uống đủ liều theo đơn đã duyệt.',
        }),
      });
      setMsg(`Đã ghi nhận cho ${item.studentName} uống thuốc (${timeSlot}) và báo về phụ huynh.`);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Pill className="w-6 h-6 text-rose-600" />
          Y tế học đường & Quản lý Dặn thuốc
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Y tế trường kiểm tra ảnh đơn thuốc và phê duyệt; Y tế / GVCN ghi nhận từng cữ uống thuốc báo realtime về phụ huynh.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-rose-600" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Chưa có phiếu dặn thuốc nào trong hộp thư.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">
                    {m.studentName} ({m.className}) — {m.medicineName}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Liều dùng: {m.dosage} · Hiệu lực: <strong>{m.startDate} → {m.endDate}</strong>
                  </div>
                  {m.parentName && (
                    <div className="text-xs text-slate-500">
                      PH: {m.parentName} ({m.parentPhone})
                    </div>
                  )}
                  {m.allergyNotes && (
                    <div className="text-xs text-rose-700 mt-1">Lưu ý dị ứng: {m.allergyNotes}</div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoomImage(m.prescriptionImageUrl)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                  >
                    Xem ảnh đơn thuốc
                  </button>
                  <span
                    className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-bold ${
                      m.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : m.status === 'REJECTED'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {m.status === 'APPROVED'
                      ? 'Y tế đã duyệt'
                      : m.status === 'REJECTED'
                        ? 'Đã từ chối'
                        : 'Chờ Y tế duyệt'}
                  </span>
                </div>
              </div>

              {m.status === 'PENDING_NURSE' && canReview && (
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleReview(m.id, 'APPROVED')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Y tế phê duyệt đơn thuốc
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(m.id, 'REJECTED')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
                  >
                    <XCircle className="w-4 h-4" />
                    Từ chối
                  </button>
                </div>
              )}

              {m.status === 'APPROVED' && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-bold text-slate-700">
                    Xác nhận cho uống thuốc hôm nay:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {m.scheduleTimes.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => handleAdminister(m, slot)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                      >
                        ✓ Đã cho uống ({slot})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {m.logs.length > 0 && (
                <div className="text-xs text-emerald-700 space-y-1">
                  {m.logs.slice(0, 3).map((l) => (
                    <div key={l.id}>
                      ✓ {l.administeredDate} · {l.timeSlot} — {l.administeredBy}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {zoomImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setZoomImage(null)}
        >
          <div className="bg-white rounded-2xl p-4 max-w-xl w-full space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900">Ảnh đơn thuốc đính kèm</h3>
              <button type="button" onClick={() => setZoomImage(null)} className="text-xs text-slate-500">
                Đóng
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoomImage} alt="Đơn thuốc" className="w-full max-h-[70vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
}
