'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  FileSignature,
  Loader2,
  Plus,
  Users,
} from 'lucide-react';
import { apiJson, fetchCurrentProfile } from '@/lib/api';

interface ConsentSummary {
  id: string;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  targetScope: string;
  className: string | null;
  deadline: string;
  status: string;
  totalStudents: number;
  approvedCount: number;
  declinedCount: number;
  pendingCount: number;
}

interface ConsentDetail {
  form: { id: string; title: string; deadline: string; status: string };
  summary: { totalStudents: number; approvedCount: number; declinedCount: number; pendingCount: number };
  responded: Array<{
    studentId: string;
    studentName: string;
    className: string;
    parentName: string;
    decision: string;
    note: string | null;
    respondedAt: string;
  }>;
  pending: Array<{
    studentId: string;
    studentName: string;
    className: string;
    parents: Array<{ fullName: string; phone: string }>;
  }>;
}

export default function TeacherConsentsPage() {
  const [forms, setForms] = useState<ConsentSummary[]>([]);
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [userRole, setUserRole] = useState<string>('TEACHER');
  const [targetScope, setTargetScope] = useState<'CLASS' | 'ALL_SCHOOL'>('CLASS');
  const [selectedDetail, setSelectedDetail] = useState<ConsentDetail | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('FIELD_TRIP');
  const [classId, setClassId] = useState('');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 16);
  });
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [me, fRes, cRes] = await Promise.all([
        fetchCurrentProfile().catch(() => null),
        apiJson<ConsentSummary[]>('/consents'),
        apiJson<Array<{ id: string; name: string }>>('/classes').catch(() => []),
      ]);
      if (me?.currentRole) setUserRole(me.currentRole);
      setForms(Array.isArray(fRes) ? fRes : []);
      const clsList = Array.isArray(cRes) ? cRes : [];
      setClasses(clsList);
      if (clsList[0]?.id) setClassId((p) => p || clsList[0].id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await apiJson('/consents', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          category,
          targetScope,
          classId: targetScope === 'CLASS' ? classId : undefined,
          deadline: new Date(deadline).toISOString(),
        }),
      });
      setMsg('Đã phát hành phiếu đồng ý điện tử tới phụ huynh.');
      setTitle('');
      setDescription('');
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const openDetail = async (id: string) => {
    try {
      const d = await apiJson<ConsentDetail>(`/consents/${id}/responses`);
      setSelectedDetail(d);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRemind = async (id: string) => {
    try {
      const res = await apiJson<{ remindedParentsCount: number }>(`/consents/${id}/remind`, {
        method: 'POST',
      });
      setMsg(`Đã gửi nhắc lại tới ${res.remindedParentsCount} phụ huynh chưa phản hồi.`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileSignature className="w-6 h-6 text-violet-600" />
            Quản lý Phiếu đồng ý điện tử
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi phụ huynh đã đồng ý / từ chối / chưa phản hồi và gửi nhắc lại 1-chạm.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Tạo phiếu đồng ý mới
        </button>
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

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
        >
          <h2 className="font-bold text-slate-900">Phát hành phiếu đồng ý mới</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề phiếu (VD: Dã ngoại Thảo Cầm Viên)"
              className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="FIELD_TRIP">Dã ngoại / Tham quan</option>
              <option value="HEALTH_CHECK">Khám sức khỏe</option>
              <option value="EXTRACURRICULAR">Ngoại khóa / CLB</option>
              <option value="MEDIA_PHOTO">Chụp ảnh / Truyền thông</option>
            </select>
          </div>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Nội dung chi tiết kế hoạch, thời gian, chi phí (nếu có)..."
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(userRole === 'SCHOOL_ADMIN' || userRole === 'SUPER_ADMIN') && (
              <select
                value={targetScope}
                onChange={(e) => setTargetScope(e.target.value as 'CLASS' | 'ALL_SCHOOL')}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                <option value="CLASS">Áp dụng 1 lớp cụ thể</option>
                <option value="ALL_SCHOOL">Phát hành Toàn trường</option>
              </select>
            )}
            {targetScope === 'CLASS' && (
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                required
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp {c.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="datetime-local"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold"
            >
              Phát hành phiếu
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-violet-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {forms.map((f) => (
            <div
              key={f.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[11px] font-bold">
                    {f.categoryLabel}
                  </span>
                  <h3 className="font-bold text-slate-900 mt-1">{f.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {f.className ? `Lớp ${f.className}` : 'Toàn trường'} · Hạn:{' '}
                    {new Date(f.deadline).toLocaleString('vi-VN')}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                  {f.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-emerald-50 p-2">
                  <div className="font-bold text-emerald-700 text-base">{f.approvedCount}</div>
                  <div className="text-emerald-700">Đồng ý</div>
                </div>
                <div className="rounded-lg bg-rose-50 p-2">
                  <div className="font-bold text-rose-700 text-base">{f.declinedCount}</div>
                  <div className="text-rose-700">Từ chối</div>
                </div>
                <div className="rounded-lg bg-amber-50 p-2">
                  <div className="font-bold text-amber-800 text-base">{f.pendingCount}</div>
                  <div className="text-amber-800">Chưa phản hồi</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
                <button
                  type="button"
                  onClick={() => openDetail(f.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
                >
                  <Users className="w-3.5 h-3.5" />
                  Xem danh sách chi tiết
                </button>
                {f.pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleRemind(f.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    Nhắc {f.pendingCount} PH chưa phản hồi
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedDetail && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900">
              Chi tiết phản hồi: {selectedDetail.form.title}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Đóng
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-xs font-bold text-amber-800 mb-2">
                Chưa phản hồi ({selectedDetail.pending.length})
              </h4>
              <div className="space-y-1.5 text-xs">
                {selectedDetail.pending.map((s) => (
                  <div key={s.studentId} className="rounded-lg bg-amber-50 border border-amber-200 p-2.5">
                    <div className="font-semibold text-slate-900">
                      {s.studentName} ({s.className})
                    </div>
                    <div className="text-slate-600">
                      PH: {s.parents.map((p) => `${p.fullName} (${p.phone})`).join(', ') || 'Chưa liên kết'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-bold text-emerald-800 mb-2">
                Đã phản hồi ({selectedDetail.responded.length})
              </h4>
              <div className="space-y-1.5 text-xs">
                {selectedDetail.responded.map((r) => (
                  <div key={r.studentId} className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {r.studentName} ({r.className})
                      </span>
                      <span
                        className={`font-bold ${
                          r.decision === 'APPROVED' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {r.decision === 'APPROVED' ? 'Đồng ý' : 'Từ chối'}
                      </span>
                    </div>
                    <div className="text-slate-500">
                      PH: {r.parentName} · {new Date(r.respondedAt).toLocaleString('vi-VN')}
                    </div>
                    {r.note && <div className="text-slate-700 italic mt-0.5">{r.note}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
