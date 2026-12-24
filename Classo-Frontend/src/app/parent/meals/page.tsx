'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Save,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  switchSeededRoleSession,
} from '@/lib/api';

interface MenuDay {
  dayOfWeek: number;
  dayLabel: string;
  dateStr: string;
  lunchMain: string;
  lunchSide: string;
  lunchSoup: string;
  fruit: string;
  afternoonSnack: string;
  allergenTags: string[];
  isToday: boolean;
  isPast: boolean;
  canModify: boolean;
  lockReason: string | null;
}

interface ChildMealInfo {
  studentId: string;
  studentCode: string;
  fullName: string;
  className: string;
  gradeLevel: number | null;
  cuts: Array<{
    id: string;
    mealDate: string;
    reason: string | null;
    refundAmount: number;
    status: string;
  }>;
  monthCutCount: number;
  monthRefundAmount: number;
  dietaryProfile: {
    allergens: string[];
    otherAllergy: string;
    substituteNote: string;
    updatedAt: string | null;
  };
}

interface WeeklyMealsData {
  mealPricePerDay: number;
  cutoffTimeLabel: string;
  currentVnDate: string;
  currentVnTime: string;
  isTodayLocked: boolean;
  menu: MenuDay[];
  children: ChildMealInfo[];
}

const ALLERGEN_OPTIONS = [
  'Hải sản / Cá',
  'Sữa bò',
  'Đậu phộng',
  'Trứng',
  'Đậu nành',
  'Gluten / Lúa mì',
];

export default function ParentMealsPage() {
  const router = useRouter();
  const [data, setData] = useState<WeeklyMealsData | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [allergens, setAllergens] = useState<string[]>([]);
  const [otherAllergy, setOtherAllergy] = useState('');
  const [substituteNote, setSubstituteNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyDate, setBusyDate] = useState<string | null>(null);
  const [savingAllergy, setSavingAllergy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMeals = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent/meals');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const me = await fetchCurrentProfile();
      if (me.currentRole !== 'PARENT') {
        await switchSeededRoleSession('PARENT');
      }
      const res = await apiJson<WeeklyMealsData>('/meals/weekly');
      setData(res);
      const firstId = res.children[0]?.studentId ?? '';
      setSelectedStudentId((prev) => prev || firstId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadMeals();
  }, [loadMeals]);

  const activeChild = useMemo(
    () => data?.children.find((c) => c.studentId === selectedStudentId) ?? data?.children[0] ?? null,
    [data, selectedStudentId],
  );

  useEffect(() => {
    if (!activeChild) return;
    setAllergens(activeChild.dietaryProfile.allergens ?? []);
    setOtherAllergy(activeChild.dietaryProfile.otherAllergy ?? '');
    setSubstituteNote(activeChild.dietaryProfile.substituteNote ?? '');
  }, [activeChild]);

  const cutMap = useMemo(() => {
    const map = new Map<string, { id: string; refundAmount: number }>();
    for (const c of activeChild?.cuts ?? []) {
      map.set(c.mealDate, { id: c.id, refundAmount: c.refundAmount });
    }
    return map;
  }, [activeChild]);

  const handleToggleCut = async (day: MenuDay) => {
    if (!activeChild || !day.canModify) return;
    setBusyDate(day.dateStr);
    setError(null);
    setMsg(null);
    try {
      const existing = cutMap.get(day.dateStr);
      if (existing) {
        await apiJson(`/meals/cut/${existing.id}`, { method: 'DELETE' });
        setMsg(`Đã hủy báo cắt cơm ngày ${day.dateStr} cho ${activeChild.fullName}.`);
      } else {
        await apiJson('/meals/cut', {
          method: 'POST',
          body: JSON.stringify({
            studentId: activeChild.studentId,
            mealDate: day.dateStr,
            reason: 'Phụ huynh báo cắt cơm bán trú qua Classo',
          }),
        });
        setMsg(
          `Đã báo cắt cơm ngày ${day.dateStr} cho ${activeChild.fullName} (hoàn trừ ${(data?.mealPricePerDay ?? 35000).toLocaleString('vi-VN')}đ).`,
        );
      }
      await loadMeals();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyDate(null);
    }
  };

  const toggleAllergen = (tag: string) => {
    setAllergens((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSaveAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild) return;
    setSavingAllergy(true);
    setError(null);
    setMsg(null);
    try {
      await apiJson(`/meals/allergy/${activeChild.studentId}`, {
        method: 'PUT',
        body: JSON.stringify({ allergens, otherAllergy, substituteNote }),
      });
      setMsg(`Đã lưu & đồng bộ hồ sơ dị ứng thực phẩm của ${activeChild.fullName} tới Nhà bếp & GVCN.`);
      await loadMeals();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingAllergy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Header */}
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto space-y-3">
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Hôm nay của con
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Utensils className="w-6 h-6 text-amber-400" />
                Thực đơn Bán trú, Cắt cơm &amp; Dị ứng
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Đơn giá: 35.000đ/ngày (bữa trưa + bữa xế 14:35) · Báo cắt cơm trước <strong>08:00 sáng</strong> để hoàn tiền ăn.
              </p>
            </div>

            {data && data.children.length > 1 && (
              <div className="flex items-center gap-2 flex-wrap">
                {data.children.map((c) => (
                  <button
                    key={c.studentId}
                    type="button"
                    onClick={() => setSelectedStudentId(c.studentId)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      c.studentId === activeChild?.studentId
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {c.fullName} ({c.className})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {/* Status strip */}
        {data && activeChild && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500">Giờ chốt bếp hôm nay</div>
                <div className="text-base font-bold text-slate-900 mt-0.5">
                  08:00 sáng (Hiện tại {data.currentVnTime})
                </div>
              </div>
              <span
                className={`inline-flex items-center whitespace-nowrap gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                  data.isTodayLocked
                    ? 'bg-slate-100 text-slate-600'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {data.isTodayLocked ? <Lock className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                {data.isTodayLocked ? 'Đã khóa hôm nay' : 'Đang mở'}
              </span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Số ngày cắt cơm tháng này</div>
              <div className="text-xl font-bold text-amber-600 mt-0.5">
                {activeChild.monthCutCount} ngày
              </div>
              <div className="text-[11px] text-slate-500">
                Dự kiến hoàn trừ: <strong>{activeChild.monthRefundAmount.toLocaleString('vi-VN')}đ</strong>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Cảnh báo dị ứng thực phẩm</div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {allergens.length > 0 ? allergens.join(', ') : 'Chưa ghi nhận dị ứng'}
              </div>
              <div className="text-[11px] text-slate-500">Đồng bộ trực tiếp Nhà bếp &amp; GVCN</div>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {msg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{msg}</span>
          </div>
        )}

        {loading || !data ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
            Đang tải thực đơn bán trú tuần...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Weekly Menu + 1-click Cut */}
            <div className="lg:col-span-2 space-y-3">
              <h2 className="font-bold text-slate-900 text-base">
                Thực đơn 5 ngày trong tuần &amp; Báo cắt cơm 1-chạm
              </h2>

              {data.menu.map((day) => {
                const isCut = cutMap.has(day.dateStr);
                const matchingAllergens = day.allergenTags.filter((t) => allergens.includes(t));
                const isBusy = busyDate === day.dateStr;

                return (
                  <div
                    key={day.dateStr}
                    className={`bg-white rounded-2xl border p-4 shadow-xs transition ${
                      isCut
                        ? 'border-amber-300 bg-amber-50/40'
                        : day.isToday
                          ? 'border-blue-300'
                          : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-slate-900">
                          {day.dayLabel} ({day.dateStr})
                        </span>
                        {day.isToday && (
                          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-bold">
                            Hôm nay
                          </span>
                        )}
                        {isCut && (
                          <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            ✓ Đã báo cắt cơm (-35.000đ)
                          </span>
                        )}
                        {matchingAllergens.length > 0 && (
                          <span className="inline-flex items-center whitespace-nowrap gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            Có món dị ứng ({matchingAllergens.join(', ')}) → Khay riêng
                          </span>
                        )}
                      </div>

                      <div>
                        {day.canModify ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleCut(day)}
                            className={`inline-flex items-center whitespace-nowrap gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                              isCut
                                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                            }`}
                          >
                            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            {isCut ? 'Hủy cắt cơm' : 'Báo cắt cơm (-35k)'}
                          </button>
                        ) : (
                          <span className="inline-flex items-center whitespace-nowrap gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-semibold">
                            <Lock className="w-3 h-3" />
                            {day.lockReason}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 text-xs">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-700">Bữa trưa (11:00 – 11:45):</div>
                        <ul className="space-y-0.5 text-slate-600 list-disc pl-4">
                          <li>Món mặn: <strong className="text-slate-800">{day.lunchMain}</strong></li>
                          <li>Món phụ: {day.lunchSide}</li>
                          <li>Canh: {day.lunchSoup}</li>
                          <li>Tráng miệng: {day.fruit}</li>
                        </ul>
                      </div>
                      <div className="space-y-1">
                        <div className="font-bold text-slate-700">Bữa xế chiều (14:35):</div>
                        <p className="text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                          {day.afternoonSnack}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Allergy Profile Form */}
            <div className="space-y-3">
              <h2 className="font-bold text-slate-900 text-base">
                Khai báo Dị ứng thực phẩm
              </h2>
              <form
                onSubmit={handleSaveAllergy}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 sticky top-4"
              >
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>
                    Thông tin dị ứng của <strong>{activeChild?.fullName}</strong> được đồng bộ tức thì tới Nhà bếp &amp; GVCN để chuẩn bị khay ăn riêng dán tên bé.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Chọn nhóm thực phẩm dị ứng:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGEN_OPTIONS.map((tag) => {
                      const active = allergens.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleAllergen(tag)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            active
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Dị ứng khác (nếu có)
                  </label>
                  <input
                    type="text"
                    value={otherAllergy}
                    onChange={(e) => setOtherAllergy(e.target.value)}
                    placeholder="VD: Dứa tươi, mật ong..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Đề nghị món thay thế cho Nhà bếp
                  </label>
                  <textarea
                    rows={3}
                    value={substituteNote}
                    onChange={(e) => setSubstituteNote(e.target.value)}
                    placeholder="VD: Nếu bữa có tôm/cá, đề nghị đổi sang thịt nạc thăn băm hoặc trứng luộc."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingAllergy}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition inline-flex items-center justify-center gap-2"
                >
                  {savingAllergy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Lưu &amp; Đồng bộ Nhà bếp
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
