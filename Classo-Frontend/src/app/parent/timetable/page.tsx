'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Backpack,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  MapPin,
  User,
  Utensils,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  ProfileData,
  switchSeededRoleSession,
} from '@/lib/api';

interface ScheduleSlot {
  dayOfWeek: number;
  period: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  teacherName: string;
  room: string;
  className: string;
}

const DAY_TABS = [
  { dayOfWeek: 2, label: 'Thứ 2' },
  { dayOfWeek: 3, label: 'Thứ 3' },
  { dayOfWeek: 4, label: 'Thứ 4' },
  { dayOfWeek: 5, label: 'Thứ 5' },
  { dayOfWeek: 6, label: 'Thứ 6' },
];

function getNextSchoolDay(): { dayOfWeek: number; label: string } {
  const now = new Date();
  const jsDay = now.getDay(); // 0=Sun, 1=Mon..6=Sat
  // Next school day in 2..6 (Mon..Fri)
  if (jsDay === 5 || jsDay === 6 || jsDay === 0) {
    return { dayOfWeek: 2, label: 'Thứ 2 tuần tới' };
  }
  const next = jsDay + 2; // Mon(1)->Tue(3), Tue(2)->Wed(4), Wed(3)->Thu(5), Thu(4)->Fri(6)
  const found = DAY_TABS.find((d) => d.dayOfWeek === next) ?? DAY_TABS[0];
  return { dayOfWeek: found.dayOfWeek, label: `Ngày mai (${found.label})` };
}

function generateSupplyChecklist(
  slots: ScheduleSlot[],
  dayOfWeek: number,
  gradeLevel?: number | null,
): Array<{ id: string; text: string; reason: string }> {
  const items: Array<{ id: string; text: string; reason: string }> = [];
  const names = slots.map((s) => s.subjectName.toLowerCase()).join(' | ');

  if (dayOfWeek === 2) {
    items.push({
      id: 'uniform-mon',
      text:
        gradeLevel && gradeLevel >= 4
          ? 'Áo sơ mi trắng logo trường, quần/váy xanh tím than, khăn quàng đỏ & thẻ học sinh'
          : 'Áo sơ mi trắng logo trường, quần/váy xanh tím than & thẻ học sinh',
      reason: 'Thứ 2 Chào cờ đầu tuần',
    });
  } else {
    items.push({
      id: 'uniform-reg',
      text: 'Áo polo đồng phục xanh trắng & giày thể thao / dép quai hậu',
      reason: 'Đồng phục thường ngày',
    });
  }

  if (/the chat|thể chất/.test(names)) {
    items.push({
      id: 'pe',
      text: 'Đồng phục Giáo dục Thể chất, giày thể thao & bình nước cá nhân có ghi tên',
      reason: 'Có tiết Giáo dục Thể chất',
    });
  }
  if (/mi thuat|mĩ thuật|mỹ thuật|nang khieu|năng khiếu/.test(names)) {
    items.push({
      id: 'art',
      text: 'Hộp bút màu, giấy vẽ A4 & bút chì tẩy',
      reason: 'Có tiết Mĩ thuật / CLB Năng khiếu',
    });
  }
  if (/am nhac|âm nhạc/.test(names)) {
    items.push({
      id: 'music',
      text: 'Sách/vở Âm nhạc & nhạc cụ cá nhân (thanh phách / sáo)',
      reason: 'Có tiết Âm nhạc',
    });
  }
  if (/tieng anh|tiếng anh/.test(names)) {
    items.push({
      id: 'eng',
      text: 'Sách Tiếng Anh Global Success & vở ghi từ vựng',
      reason: 'Có tiết Tiếng Anh',
    });
  }
  if (/tin hoc|tin học/.test(names)) {
    items.push({
      id: 'it',
      text: 'Sách & vở ghi Tin học và Công nghệ',
      reason: 'Có tiết Tin học',
    });
  }
  if (/toan|toán/.test(names)) {
    items.push({
      id: 'math',
      text: 'Sách Toán, vở ô ly, thước kẻ & bút mực tím',
      reason: 'Có tiết Toán',
    });
  }
  if (dayOfWeek === 6) {
    items.push({
      id: 'fri-blanket',
      text: 'Nhắc con mang chăn gối bán trú về giặt cuối tuần',
      reason: 'Quy định Thứ 6 hàng tuần',
    });
  }

  return items;
}

export default function ParentTimetablePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);
  const [customChecklist, setCustomChecklist] = useState<
    Array<{ id: string; dayOfWeek: number; title: string; note?: string; createdByName: string }>
  >([]);
  const nextSchoolDay = useMemo(() => getNextSchoolDay(), []);
  const [selectedDay, setSelectedDay] = useState<number>(nextSchoolDay.dayOfWeek);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTimetable = useCallback(
    async (studentIdOverride?: string) => {
      if (!getStoredToken()) {
        router.replace('/login?next=/parent/timetable');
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
        const targetId = studentIdOverride || selectedStudentId || me.children?.[0]?.id || '';
        if (targetId && !selectedStudentId) setSelectedStudentId(targetId);

        const qs = targetId ? `?studentId=${encodeURIComponent(targetId)}` : '';
        const res = await apiJson<{ slots: ScheduleSlot[] }>(`/timetable/my-schedule${qs}`);
        setSlots(Array.isArray(res?.slots) ? res.slots : []);

        const childObj = me.children?.find((c) => c.id === targetId) ?? me.children?.[0];
        if (childObj?.currentClass?.id) {
          const chkRes = await apiJson<{
            items: Array<{
              id: string;
              dayOfWeek: number;
              title: string;
              note?: string;
              createdByName: string;
            }>;
          }>(`/timetable/class/${childObj.currentClass.id}/checklist`).catch(() => ({ items: [] }));
          setCustomChecklist(Array.isArray(chkRes?.items) ? chkRes.items : []);
        } else {
          setCustomChecklist([]);
        }
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [router, selectedStudentId],
  );

  useEffect(() => {
    void loadTimetable();
  }, [loadTimetable]);

  const activeChild = useMemo(
    () => profile?.children?.find((c) => c.id === selectedStudentId) ?? profile?.children?.[0] ?? null,
    [profile, selectedStudentId],
  );

  // Load persisted checklist ticks per student + tomorrow day
  const storageKey = `classo_pack_${selectedStudentId}_${nextSchoolDay.dayOfWeek}`;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setCheckedMap(raw ? JSON.parse(raw) : {});
    } catch {
      setCheckedMap({});
    }
  }, [storageKey]);

  const toggleCheck = (id: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const tomorrowSlots = useMemo(
    () => slots.filter((s) => s.dayOfWeek === nextSchoolDay.dayOfWeek),
    [slots, nextSchoolDay.dayOfWeek],
  );

  const checklist = useMemo(() => {
    const autoItems = generateSupplyChecklist(
      tomorrowSlots,
      nextSchoolDay.dayOfWeek,
      activeChild?.currentClass?.gradeLevel,
    );
    const teacherItems = customChecklist
      .filter((c) => c.dayOfWeek === 0 || c.dayOfWeek === nextSchoolDay.dayOfWeek)
      .map((c) => ({
        id: `custom-${c.id}`,
        text: c.title,
        reason: `GVCN dặn thêm${c.note ? ` · ${c.note}` : ''}`,
      }));
    return [...teacherItems, ...autoItems];
  }, [tomorrowSlots, nextSchoolDay.dayOfWeek, activeChild, customChecklist]);

  const daySlots = useMemo(
    () => slots.filter((s) => s.dayOfWeek === selectedDay).sort((a, b) => a.period - b.period),
    [slots, selectedDay],
  );

  const packedCount = checklist.filter((c) => checkedMap[c.id]).length;

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto space-y-3">
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Hôm nay của con
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Calendar className="w-6 h-6 text-indigo-400" />
                Thời khóa biểu 2 buổi &amp; Đồ dùng ngày mai
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                {activeChild
                  ? `${activeChild.fullName} · Lớp ${activeChild.currentClass?.name || '—'} · Tự động nhắc chuẩn bị cặp sách theo môn học`
                  : 'Đồng bộ trực tiếp từ thời khóa biểu Sáng – Chiều của nhà trường'}
              </p>
            </div>

            {profile?.children && profile.children.length > 1 && (
              <div className="flex items-center gap-2 flex-wrap">
                {profile.children.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentId(c.id);
                      void loadTimetable(c.id);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      c.id === activeChild?.id
                        ? 'bg-indigo-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {c.fullName} ({c.currentClass?.name || '—'})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Tomorrow Supply Checklist */}
        <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Backpack className="w-5 h-5 text-indigo-600" />
              <h2 className="font-bold text-slate-900 text-base">
                Checklist đồ dùng cần mang — {nextSchoolDay.label}
              </h2>
            </div>
            <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
              Đã chuẩn bị {packedCount}/{checklist.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {checklist.map((item) => {
              const done = Boolean(checkedMap[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleCheck(item.id)}
                  className={`text-left rounded-xl border p-3 transition flex items-start gap-2.5 ${
                    done
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : 'bg-slate-50/80 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold ${
                        done ? 'line-through text-slate-500' : 'text-slate-900'
                      }`}
                    >
                      {item.text}
                    </div>
                    <div className="text-[11px] text-indigo-600 mt-0.5">{item.reason}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Full 2-Session Timetable */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Lịch học Sáng – Chiều lớp {activeChild?.currentClass?.name || ''}
            </h2>
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {DAY_TABS.map((d) => (
                <button
                  key={d.dayOfWeek}
                  type="button"
                  onClick={() => setSelectedDay(d.dayOfWeek)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    selectedDay === d.dayOfWeek
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600 mx-auto" />
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {/* Morning */}
              <div className="space-y-2">
                <div className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-extrabold uppercase">
                  Buổi Sáng (Tiết 1 – Tiết 4 · 07:30 – 10:30)
                </div>
                {daySlots
                  .filter((s) => s.period <= 4)
                  .map((slot) => (
                    <div
                      key={`${slot.dayOfWeek}-${slot.period}`}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 border-l-4 border-l-indigo-600 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                          <span className="text-[9px] font-bold text-slate-400">TIẾT</span>
                          <span className="text-sm font-extrabold text-slate-900 leading-none">
                            {slot.period}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900">{slot.subjectName}</div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-0.5">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {slot.startTime} – {slot.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <User className="w-3.5 h-3.5" /> {slot.teacherName}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" /> {slot.room}
                      </span>
                    </div>
                  ))}
              </div>

              {/* Lunch Break Strip */}
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Utensils className="w-4 h-4 text-amber-600" />
                  Ăn trưa &amp; Nghỉ bán trú: 11:00 – 13:45
                </span>
                <Link href="/parent/meals" className="font-bold text-amber-800 hover:underline">
                  Xem thực đơn &amp; Báo cắt cơm →
                </Link>
              </div>

              {/* Afternoon */}
              <div className="space-y-2">
                <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-extrabold uppercase">
                  Buổi Chiều (Tiết 5 – Tiết 7 · 14:00 – 16:05)
                </div>
                {daySlots.filter((s) => s.period >= 5).length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-400 text-center">
                    Không có tiết buổi chiều cho ngày này.
                  </div>
                ) : (
                  daySlots
                    .filter((s) => s.period >= 5)
                    .map((slot) => (
                      <div
                        key={`${slot.dayOfWeek}-${slot.period}`}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 border-l-4 border-l-amber-500 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[9px] font-bold text-slate-400">TIẾT</span>
                            <span className="text-sm font-extrabold text-slate-900 leading-none">
                              {slot.period}
                            </span>
                          </div>
                          <div>
                            <div className="text-sm font-bold text-slate-900">{slot.subjectName}</div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> {slot.startTime} – {slot.endTime}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <User className="w-3.5 h-3.5" /> {slot.teacherName}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-amber-600" /> {slot.room}
                        </span>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
