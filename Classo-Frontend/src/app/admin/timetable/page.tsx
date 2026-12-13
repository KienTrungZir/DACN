'use client';

import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Edit3, Save, X } from 'lucide-react';
import {
  DemoTimetableSlot,
  loadDemoTimetable,
  saveDemoTimetable,
} from '@/lib/demo-sync';

const DAYS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
const PERIODS = [
  { period: 1, time: '07:15 - 08:00' },
  { period: 2, time: '08:05 - 08:50' },
  { period: 3, time: '09:05 - 09:50' },
  { period: 4, time: '09:55 - 10:40' },
  { period: 5, time: '10:45 - 11:30' },
];

export default function AdminTimetablePage() {
  const [selectedClass, setSelectedClass] = useState('10A1');
  const [schedule, setSchedule] = useState<Record<string, DemoTimetableSlot[]>>({});
  const [editing, setEditing] = useState<{
    day: string;
    period: number;
    time: string;
    subject: string;
    teacher: string;
    room: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setSchedule(loadDemoTimetable(selectedClass));
  }, [selectedClass]);

  const getSlot = (day: string, period: number) =>
    (schedule[day] ?? []).find((s) => s.period === period);

  const openEditor = (day: string, period: number, time: string) => {
    const existing = getSlot(day, period);
    setEditing({
      day,
      period,
      time,
      subject: existing?.subject ?? '',
      teacher: existing?.teacher ?? '',
      room: existing?.room ?? 'Phòng 201',
    });
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.subject.trim()) return;
    const daySlots = [...(schedule[editing.day] ?? [])].filter((s) => s.period !== editing.period);
    daySlots.push({
      day: editing.day,
      period: editing.period,
      time: editing.time,
      subject: editing.subject.trim(),
      teacher: editing.teacher.trim() || 'GV Bộ môn',
      room: editing.room.trim() || 'Phòng 201',
      accent: 'border-l-blue-600',
    });
    daySlots.sort((a, b) => a.period - b.period);

    const next = { ...schedule, [editing.day]: daySlots };
    setSchedule(next);
    saveDemoTimetable(selectedClass, next);
    setEditing(null);
    setToast(`Đã cập nhật ${editing.day} · Tiết ${editing.period} lớp ${selectedClass} — tự đồng bộ sang Cổng Học Sinh!`);
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-blue-600" />
            Quản lý Thời khóa biểu tuần
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Chạm vào bất kỳ ô tiết học nào để chỉnh sửa môn, giáo viên hoặc phòng học. Thay đổi tự đồng bộ sang Cổng Học Sinh.
          </p>
        </div>

        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
          className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 shadow-xs"
        >
          <option value="10A1">Lớp 10A1 (Khối 10)</option>
          <option value="10A2">Lớp 10A2 (Khối 10)</option>
          <option value="11A1">Lớp 11A1 (Khối 11)</option>
        </select>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Weekly Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <th className="py-3 px-4 text-left w-32">Tiết / Giờ</th>
              {DAYS.map((day) => (
                <th key={day} className="py-3 px-3 text-left">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {PERIODS.map(({ period, time }) => (
              <tr key={period}>
                <td className="py-3 px-4 align-top bg-slate-50/50 border-r border-slate-100">
                  <div className="text-sm font-extrabold text-slate-900">Tiết {period}</div>
                  <div className="text-[11px] text-slate-500">{time}</div>
                </td>
                {DAYS.map((day) => {
                  const slot = getSlot(day, period);
                  return (
                    <td key={day} className="p-2 align-top border-r border-slate-100 last:border-r-0">
                      <button
                        type="button"
                        onClick={() => openEditor(day, period, time)}
                        className={`w-full text-left p-2.5 rounded-xl border transition group ${
                          slot
                            ? 'bg-slate-50/80 hover:bg-blue-50/70 border-slate-200/80 hover:border-blue-300'
                            : 'bg-white hover:bg-slate-50 border-dashed border-slate-200 text-slate-400'
                        }`}
                      >
                        {slot ? (
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-1">
                              <span className="text-xs font-bold text-slate-900 leading-snug">
                                {slot.subject}
                              </span>
                              <Edit3 className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 shrink-0" />
                            </div>
                            <div className="text-[11px] text-slate-600">{slot.teacher}</div>
                            <div className="text-[10px] font-semibold text-blue-600">{slot.room}</div>
                          </div>
                        ) : (
                          <div className="text-[11px] py-3 text-center">+ Thêm tiết</div>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Slot Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSlot}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Sửa TKB Lớp {selectedClass} · {editing.day} · Tiết {editing.period}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Môn học</label>
              <input
                type="text"
                value={editing.subject}
                onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                placeholder="VD: Toán học (Đại số)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Giáo viên</label>
              <input
                type="text"
                value={editing.teacher}
                onChange={(e) => setEditing({ ...editing, teacher: e.target.value })}
                placeholder="VD: Thầy Nguyễn Văn A"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phòng học</label>
              <input
                type="text"
                value={editing.room}
                onChange={(e) => setEditing({ ...editing, room: e.target.value })}
                placeholder="VD: Phòng 201"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white"
              >
                <Save className="w-3.5 h-3.5" />
                Lưu tiết học
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
