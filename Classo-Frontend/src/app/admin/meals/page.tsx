'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  Save,
  Utensils,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface MenuDay {
  dayOfWeek: number;
  dayLabel: string;
  lunchMain: string;
  lunchSide: string;
  lunchSoup: string;
  fruit: string;
  afternoonSnack: string;
  allergenTags: string[];
}

interface KitchenSummary {
  date: string;
  cutCount: number;
  cuts: Array<{
    id: string;
    studentName: string;
    studentCode: string;
    className: string;
    parentName: string;
    reason: string | null;
    refundAmount: number;
  }>;
  allergyStudents: Array<{
    studentId: string;
    studentName: string;
    className: string;
    allergens: string[];
    otherAllergy: string | null;
    substituteNote: string | null;
  }>;
}

export default function AdminMealsPage() {
  const [tab, setTab] = useState<'KITCHEN' | 'MENU'>('KITCHEN');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState<KitchenSummary | null>(null);
  const [menu, setMenu] = useState<MenuDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, menuRes] = await Promise.all([
        apiJson<KitchenSummary>(`/meals/kitchen-summary?date=${encodeURIComponent(date)}`),
        apiJson<MenuDay[]>('/meals/menu'),
      ]);
      setSummary(sumRes);
      setMenu(Array.isArray(menuRes) ? menuRes : []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateField = (idx: number, field: keyof MenuDay, value: string) => {
    setMenu((prev) =>
      prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d)),
    );
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      await apiJson('/meals/menu', {
        method: 'PUT',
        body: JSON.stringify({ menu }),
      });
      setMsg('Đã lưu Thực đơn bán trú tuần mới & đồng bộ tức thì tới Cổng Phụ huynh!');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Utensils className="w-6 h-6 text-amber-600" />
            Quản lý Bán trú, Chốt cắt cơm &amp; Thực đơn tuần
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Chốt danh sách cắt cơm gửi Nhà bếp lúc 08:15, theo dõi học sinh dị ứng và cập nhật thực đơn Thứ 2 – Thứ 6.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTab('KITCHEN')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              tab === 'KITCHEN' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Chốt bếp &amp; Dị ứng
          </button>
          <button
            type="button"
            onClick={() => setTab('MENU')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
              tab === 'MENU' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Soạn Thực đơn tuần
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-600" />
        </div>
      ) : tab === 'KITCHEN' && summary ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-amber-600" />
              <div>
                <div className="text-xs text-slate-500">Ngày chốt danh sách Nhà bếp</div>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-0.5 rounded-lg border border-slate-300 px-2.5 py-1 text-sm font-semibold text-slate-800"
                />
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="text-right">
                <div className="text-xs text-slate-500">Báo cắt cơm ngày này</div>
                <div className="text-lg font-extrabold text-amber-600">{summary.cutCount} suất</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Học sinh cần khay dị ứng</div>
                <div className="text-lg font-extrabold text-rose-600">
                  {summary.allergyStudents.length} HS
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Meal Cuts */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-bold text-slate-900 text-sm">
                Danh sách báo cắt cơm ngày {summary.date} ({summary.cutCount})
              </h2>
              {summary.cuts.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                  Không có học sinh nào báo cắt cơm trong ngày này.
                </p>
              ) : (
                <div className="space-y-2">
                  {summary.cuts.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {c.studentName} ({c.className})
                        </div>
                        <div className="text-slate-600">
                          PH: {c.parentName} · {c.reason || 'Báo cắt cơm bán trú'}
                        </div>
                      </div>
                      <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-bold">
                        -{c.refundAmount.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Allergy Students */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                Học sinh có dị ứng thực phẩm — Cần khay ăn riêng ({summary.allergyStudents.length})
              </h2>
              {summary.allergyStudents.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                  Chưa có phụ huynh nào khai báo dị ứng thực phẩm.
                </p>
              ) : (
                <div className="space-y-2">
                  {summary.allergyStudents.map((st) => (
                    <div
                      key={st.studentId}
                      className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          {st.studentName} ({st.className})
                        </span>
                        <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px]">
                          Khay riêng
                        </span>
                      </div>
                      <div className="text-rose-800 font-semibold">
                        Dị ứng: {[...st.allergens, st.otherAllergy].filter(Boolean).join(', ')}
                      </div>
                      {st.substituteNote && (
                        <div className="text-slate-700 italic">
                          Đề nghị thay thế: {st.substituteNote}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSaveMenu} className="space-y-4">
          {menu.map((day, idx) => (
            <div
              key={day.dayOfWeek}
              className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs"
            >
              <div className="font-bold text-slate-900 text-sm">{day.dayLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Món mặn chính</label>
                  <input
                    type="text"
                    value={day.lunchMain}
                    onChange={(e) => updateField(idx, 'lunchMain', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Món phụ / Xào</label>
                  <input
                    type="text"
                    value={day.lunchSide}
                    onChange={(e) => updateField(idx, 'lunchSide', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Món canh</label>
                  <input
                    type="text"
                    value={day.lunchSoup}
                    onChange={(e) => updateField(idx, 'lunchSoup', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Tráng miệng</label>
                  <input
                    type="text"
                    value={day.fruit}
                    onChange={(e) => updateField(idx, 'fruit', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-500 font-semibold mb-1">
                    Bữa xế chiều (14:35)
                  </label>
                  <input
                    type="text"
                    value={day.afternoonSnack}
                    onChange={(e) => updateField(idx, 'afternoonSnack', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm transition"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu Thực đơn bán trú tuần
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
