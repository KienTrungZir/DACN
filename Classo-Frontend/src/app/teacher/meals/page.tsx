'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, Loader2, Utensils } from 'lucide-react';
import { apiJson } from '@/lib/api';

interface KitchenSummary {
  date: string;
  cutCount: number;
  cuts: Array<{
    id: string;
    studentName: string;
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

export default function TeacherMealsPage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [summary, setSummary] = useState<KitchenSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiJson<KitchenSummary>(
        `/meals/kitchen-summary?date=${encodeURIComponent(date)}`,
      );
      setSummary(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Utensils className="w-6 h-6 text-amber-600" />
            Theo dõi Bán trú, Cắt cơm &amp; Dị ứng thực phẩm
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Đồng bộ tức thì từ khai báo của Phụ huynh trên Cổng Classo (chốt bếp trước 08:15 sáng).
          </p>
        </div>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
        />
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {loading || !summary ? (
        <div className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm">
              Học sinh báo cắt cơm ngày {summary.date} ({summary.cutCount})
            </h2>
            {summary.cuts.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                Chưa có học sinh báo cắt cơm trong ngày này.
              </p>
            ) : (
              summary.cuts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {c.studentName} ({c.className})
                    </div>
                    <div className="text-slate-600">PH: {c.parentName}</div>
                  </div>
                  <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                    Cắt cơm
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              Lưu ý Dị ứng thực phẩm — Khay ăn riêng ({summary.allergyStudents.length})
            </h2>
            {summary.allergyStudents.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center bg-slate-50 rounded-xl">
                Chưa có học sinh khai báo dị ứng.
              </p>
            ) : (
              summary.allergyStudents.map((st) => (
                <div
                  key={st.studentId}
                  className="rounded-xl border border-rose-200 bg-rose-50/50 p-3 text-xs space-y-1"
                >
                  <div className="font-bold text-slate-900">
                    {st.studentName} ({st.className})
                  </div>
                  <div className="text-rose-800 font-semibold">
                    Dị ứng: {[...st.allergens, st.otherAllergy].filter(Boolean).join(', ')}
                  </div>
                  {st.substituteNote && (
                    <div className="text-slate-700 italic">{st.substituteNote}</div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
