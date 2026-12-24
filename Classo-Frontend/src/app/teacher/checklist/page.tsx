'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Backpack,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface ChecklistItem {
  id: string;
  dayOfWeek: number;
  title: string;
  note?: string;
  createdByName: string;
  createdAt: string;
}

const DAY_LABELS: Record<number, string> = {
  0: 'Mọi ngày trong tuần',
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
};

export default function TeacherChecklistPage() {
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [dayOfWeek, setDayOfWeek] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadClasses = useCallback(async () => {
    try {
      const clsRes = await apiJson<Array<{ id: string; name: string }>>('/classes');
      const list = Array.isArray(clsRes) ? clsRes : [];
      setClasses(list);
      if (list[0]?.id) setSelectedClassId((p) => p || list[0].id);
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  const loadChecklist = useCallback(async (classId: string) => {
    if (!classId) return;
    setLoading(true);
    try {
      const res = await apiJson<{ items: ChecklistItem[] }>(
        `/timetable/class/${classId}/checklist`,
      );
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    if (selectedClassId) void loadChecklist(selectedClassId);
  }, [selectedClassId, loadChecklist]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !title.trim()) return;
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      await apiJson(`/timetable/class/${selectedClassId}/checklist`, {
        method: 'POST',
        body: JSON.stringify({
          dayOfWeek: Number(dayOfWeek),
          title: title.trim(),
          note: note.trim() || undefined,
        }),
      });
      setTitle('');
      setNote('');
      setMsg('Đã thêm mục nhắc đồ dùng & tự động đồng bộ sang trang TKB của Phụ huynh!');
      await loadChecklist(selectedClassId);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (itemId: string) => {
    if (!selectedClassId) return;
    setError(null);
    try {
      await apiJson(`/timetable/class/${selectedClassId}/checklist/${itemId}`, {
        method: 'DELETE',
      });
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Backpack className="w-6 h-6 text-indigo-600" />
            Quản lý Checklist đồ dùng học tập của lớp
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tạo lời dặn chuẩn bị đồ dùng riêng theo từng thứ trong tuần — tự động hiển thị nổi bật trên Cổng Phụ huynh (`/parent/timetable`).
          </p>
        </div>

        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800"
        >
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              Lớp {c.name}
            </option>
          ))}
        </select>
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

      {/* Create Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
      >
        <h2 className="font-bold text-slate-900 text-sm">Thêm lời dặn đồ dùng mới</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={dayOfWeek}
            onChange={(e) => setDayOfWeek(Number(e.target.value))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
          >
            {Object.entries(DAY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Đồ dùng cần mang (VD: 2 tờ giấy màu thủ công + kéo đầu tròn)"
            className="sm:col-span-3 rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú thêm (tùy chọn — VD: Dùng cho tiết Hoạt động trải nghiệm)"
            className="flex-1 min-w-[240px] rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Thêm vào Checklist
          </button>
        </div>
      </form>

      {/* Existing items */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-slate-900 text-sm">
          Danh sách đồ dùng GVCN đã dặn thêm ({items.length})
        </h2>

        {loading ? (
          <div className="p-8 text-center text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin mx-auto text-indigo-600" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl">
            Chưa có mục dặn thêm nào. Hệ thống vẫn tự động nhắc các đồ dùng cơ bản theo TKB (đồng phục, GDTC, Mĩ thuật, Tiếng Anh...).
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold">
                      {DAY_LABELS[item.dayOfWeek] || `Thứ ${item.dayOfWeek}`}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{item.title}</span>
                  </div>
                  {item.note && <p className="text-xs text-slate-600 mt-1">{item.note}</p>}
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tạo bởi {item.createdByName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                  title="Xóa mục này"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
