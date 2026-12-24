'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  Pill,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  switchSeededRoleSession,
} from '@/lib/api';

interface MedicationItem {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  medicineName: string;
  dosage: string;
  scheduleTimes: string[];
  startDate: string;
  endDate: string;
  prescriptionImageUrl: string;
  allergyNotes: string | null;
  status: 'PENDING_NURSE' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  reviewerName: string | null;
  reviewedAt: string | null;
  nurseNote: string | null;
  createdAt: string;
  logs: Array<{
    id: string;
    administeredDate: string;
    timeSlot: string;
    status: string;
    note: string | null;
    administeredBy: string;
    administeredAt: string;
  }>;
}

const DEFAULT_SLOTS = ['09:30 - Ra chơi sáng', '11:30 - Sau ăn trưa', '15:00 - Ra chơi chiều'];

export default function ParentMedicationsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [items, setItems] = useState<MedicationItem[]>([]);
  const [studentId, setStudentId] = useState('');
  const [medicineName, setMedicineName] = useState('');
  const [dosage, setDosage] = useState('');
  const [scheduleTimes, setScheduleTimes] = useState<string[]>(['11:30 - Sau ăn trưa']);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [allergyNotes, setAllergyNotes] = useState('');
  const [prescriptionImageUrl, setPrescriptionImageUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent/medications');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let me = await fetchCurrentProfile();
      if (me.currentRole !== 'PARENT') {
        await switchSeededRoleSession('PARENT');
        me = await fetchCurrentProfile();
      }
      setProfile(me);
      if (me.children?.[0]?.id) {
        setStudentId((prev) => prev || me.children![0].id);
      }
      const data = await apiJson<MedicationItem[]>('/medications/my-children');
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Ảnh đơn thuốc không vượt quá 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPrescriptionImageUrl(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleSlot = (slot: string) => {
    setScheduleTimes((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!prescriptionImageUrl) {
      setError('Bắt buộc đính kèm ảnh đơn thuốc của bác sĩ trước khi gửi.');
      return;
    }
    if (scheduleTimes.length === 0) {
      setError('Vui lòng chọn ít nhất 1 khung giờ uống thuốc.');
      return;
    }
    setSubmitting(true);
    try {
      await apiJson('/medications', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          medicineName,
          dosage,
          scheduleTimes,
          startDate,
          endDate,
          prescriptionImageUrl,
          allergyNotes: allergyNotes || undefined,
        }),
      });
      setSuccessMsg('Đã gửi phiếu dặn thuốc tới bộ phận Y tế trường để phê duyệt.');
      setMedicineName('');
      setDosage('');
      setAllergyNotes('');
      setPrescriptionImageUrl('');
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-3">
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Hôm nay của con
          </Link>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Pill className="w-6 h-6 text-rose-400" />
            Phiếu dặn thuốc & Y tế học đường
          </h1>
          <p className="text-xs text-slate-300">
            Bắt buộc ghi rõ ngày bắt đầu – kết thúc và đính kèm ảnh đơn thuốc bác sĩ. Bộ phận Y tế trường sẽ duyệt trước khi cho học sinh uống thuốc.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Submit Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
        >
          <h2 className="font-bold text-slate-900 text-base">Gửi phiếu dặn thuốc mới</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Học sinh</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {(profile?.children ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.currentClass?.name || '—'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên thuốc <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={medicineName}
                onChange={(e) => setMedicineName(e.target.value)}
                placeholder="VD: Siro ho Prospan + Vitamin C"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Liều dùng & Cách uống <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              placeholder="VD: 5ml siro sau khi ăn trưa 15 phút"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ngày bắt đầu <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ngày kết thúc (tối đa 14 ngày) <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Khung giờ uống thuốc <span className="text-rose-600">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_SLOTS.map((slot) => {
                const active = scheduleTimes.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleSlot(slot)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      active
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ảnh đơn thuốc của bác sĩ <span className="text-rose-600">* (Bắt buộc)</span>
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-rose-400 rounded-xl p-4 cursor-pointer bg-slate-50 transition">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {prescriptionImageUrl ? (
                <div className="space-y-2 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={prescriptionImageUrl}
                    alt="Đơn thuốc"
                    className="max-h-40 rounded-lg border border-slate-200 mx-auto"
                  />
                  <span className="text-xs text-emerald-700 font-semibold">
                    ✓ Đã tải ảnh đơn thuốc (bấm để đổi ảnh)
                  </span>
                </div>
              ) : (
                <div className="text-center text-xs text-slate-500 space-y-1">
                  <ImagePlus className="w-6 h-6 text-slate-400 mx-auto" />
                  <div className="font-semibold text-slate-700">
                    Bấm để chụp / chọn ảnh đơn thuốc
                  </div>
                  <div>Định dạng JPG/PNG, tối đa 2MB</div>
                </div>
              )}
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Lưu ý dị ứng / Ghi chú cho Y tế trường (tùy chọn)
            </label>
            <input
              type="text"
              value={allergyNotes}
              onChange={(e) => setAllergyNotes(e.target.value)}
              placeholder="VD: Không dị ứng thuốc, lưu ý cho bé uống nhiều nước ấm"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold transition inline-flex items-center justify-center gap-2"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Pill className="w-4 h-4" />}
            Gửi phiếu dặn thuốc tới Y tế trường
          </button>
        </form>

        {/* History list */}
        <div className="space-y-3">
          <h2 className="font-bold text-slate-900 text-base">
            Lịch sử phiếu dặn thuốc & Nhật ký đã uống ({items.length})
          </h2>

          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-rose-600 mx-auto" />
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Chưa có phiếu dặn thuốc nào.
            </div>
          ) : (
            items.map((m) => (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{m.medicineName}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Liều dùng: {m.dosage} · Hiệu lực: {m.startDate} → {m.endDate}
                    </div>
                  </div>
                  <span
                    className={`whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                      m.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : m.status === 'REJECTED'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {m.status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {m.status === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
                    {m.status === 'PENDING_NURSE' && <Clock className="w-3.5 h-3.5" />}
                    {m.status === 'APPROVED'
                      ? 'Y tế đã duyệt'
                      : m.status === 'REJECTED'
                        ? 'Y tế từ chối'
                        : 'Chờ Y tế trường duyệt'}
                  </span>
                </div>

                {m.nurseNote && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Phản hồi Y tế ({m.reviewerName || 'Y tế trường'}):</strong>{' '}
                      {m.nurseNote}
                    </span>
                  </div>
                )}

                {m.logs.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-xs font-bold text-slate-700">Nhật ký đã cho uống thuốc:</div>
                    {m.logs.map((l) => (
                      <div
                        key={l.id}
                        className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
                      >
                        <span className="text-emerald-900 font-medium">
                          ✓ {l.administeredDate} · {l.timeSlot} ({l.administeredBy})
                          {l.note ? ` — ${l.note}` : ''}
                        </span>
                        <span className="text-[11px] text-emerald-700">
                          {new Date(l.administeredAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
