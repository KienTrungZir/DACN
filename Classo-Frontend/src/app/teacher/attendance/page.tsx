'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  FileText,
  Loader2,
  Save,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { apiJson, fetchCurrentProfile } from '@/lib/api';

type AttendanceStatus = 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE';

interface RosterStudent {
  studentId: string;
  rollNumber: number | null;
  studentCode: string;
  fullName: string;
  status: AttendanceStatus;
  reason: string | null;
  hasSavedRecord: boolean;
  hasApprovedLeave: boolean;
  parents: Array<{
    id: string;
    fullName: string;
    phone: string;
    relationship: string;
  }>;
}

interface TeacherClassOption {
  id: string;
  name: string;
  label: string;
}

const STATUS_CONFIG: Array<{
  key: AttendanceStatus;
  label: string;
  activeClass: string;
  idleClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'PRESENT',
    label: 'Có mặt',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    idleClass:
      'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
    icon: Check,
  },
  {
    key: 'EXCUSED_ABSENCE',
    label: 'Vắng phép',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    idleClass:
      'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-700',
    icon: FileText,
  },
  {
    key: 'UNEXCUSED_ABSENCE',
    label: 'Không phép',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
    idleClass:
      'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700',
    icon: X,
  },
  {
    key: 'LATE',
    label: 'Đi muộn',
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
    idleClass:
      'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700',
    icon: Clock,
  },
];

export default function TeacherAttendancePage() {
  const [classes, setClasses] = useState<TeacherClassOption[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<RosterStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const me = await fetchCurrentProfile();
        const map = new Map<string, TeacherClassOption>();
        for (const hc of me.teacherProfile?.homeroomClasses ?? []) {
          map.set(hc.id, { id: hc.id, name: hc.name, label: `Lớp ${hc.name} (Chủ nhiệm)` });
        }
        for (const a of me.teacherProfile?.assignments ?? []) {
          if (!map.has(a.class.id)) {
            map.set(a.class.id, {
              id: a.class.id,
              name: a.class.name,
              label: `Lớp ${a.class.name} (${a.subject.name})`,
            });
          }
        }
        if (map.size === 0) {
          const allCls = await apiJson<Array<{ id: string; name: string }>>('/classes');
          for (const c of allCls) {
            map.set(c.id, { id: c.id, name: c.name, label: `Lớp ${c.name}` });
          }
        }
        const opts = Array.from(map.values());
        setClasses(opts);
        if (opts.length > 0) setSelectedClassId(opts[0].id);
        else setLoading(false);
      } catch (err) {
        setBanner({ type: 'err', text: (err as Error).message });
        setLoading(false);
      }
    };
    void init();
  }, []);

  const loadRoster = useCallback(async (classId: string, date: string) => {
    if (!classId) return;
    setLoading(true);
    setBanner(null);
    try {
      const res = await apiJson<{ students: RosterStudent[] }>(
        `/attendance/class/${classId}?date=${date}`,
      );
      setStudents(res.students ?? []);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      void loadRoster(selectedClassId, selectedDate);
    }
  }, [selectedClassId, selectedDate, loadRoster]);

  const updateStatus = (studentId: string, status: AttendanceStatus) => {
    setStudents((prev) =>
      prev.map((s) => (s.studentId === studentId ? { ...s, status } : s)),
    );
  };

  const updateReason = (studentId: string, reason: string) => {
    setStudents((prev) =>
      prev.map((s) => (s.studentId === studentId ? { ...s, reason } : s)),
    );
  };

  const markAllPresent = () => {
    setStudents((prev) =>
      prev.map((s) => (s.hasApprovedLeave ? s : { ...s, status: 'PRESENT', reason: '' })),
    );
  };

  const handleSaveAttendance = async () => {
    if (!selectedClassId || students.length === 0) return;
    setIsSaving(true);
    setBanner(null);
    try {
      const res = await apiJson<{
        className: string;
        savedCount: number;
        alertedParentsCount: number;
      }>(`/attendance/class/${selectedClassId}/bulk`, {
        method: 'POST',
        body: JSON.stringify({
          date: selectedDate,
          records: students.map((s) => ({
            studentId: s.studentId,
            status: s.status,
            reason: s.reason?.trim() || undefined,
          })),
        }),
      });
      setBanner({
        type: 'ok',
        text: `Đã lưu điểm danh lớp ${res.className} (${res.savedCount} học sinh) vào PostgreSQL & phát ${res.alertedParentsCount} cảnh báo realtime tới Phụ huynh!`,
      });
      await loadRoster(selectedClassId, selectedDate);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setIsSaving(false);
    }
  };

  const counts = {
    present: students.filter((s) => s.status === 'PRESENT').length,
    excused: students.filter((s) => s.status === 'EXCUSED_ABSENCE').length,
    unexcused: students.filter((s) => s.status === 'UNEXCUSED_ABSENCE').length,
    late: students.filter((s) => s.status === 'LATE').length,
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Control Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Lớp phụ trách (CSDL)
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 bg-slate-50"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Ngày điểm danh
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm font-medium bg-slate-50"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={markAllPresent}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-semibold transition"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Đánh dấu tất cả Có mặt</span>
          </button>

          <button
            type="button"
            disabled={isSaving || students.length === 0}
            onClick={handleSaveAttendance}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isSaving ? 'Đang lưu...' : 'Lưu & Báo Phụ huynh'}</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center gap-3 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {banner.type === 'ok' ? (
            <BellRing className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="font-medium">{banner.text}</span>
        </div>
      )}

      {/* 4 Live KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-emerald-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Có mặt</div>
            <div className="text-xl font-bold text-emerald-600">{counts.present} HS</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Vắng có phép</div>
            <div className="text-xl font-bold text-amber-600">{counts.excused} HS</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <UserX className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Không phép</div>
            <div className="text-xl font-bold text-rose-600">{counts.unexcused} HS</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-indigo-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-semibold text-slate-500 uppercase">Đi muộn</div>
            <div className="text-xl font-bold text-indigo-600">{counts.late} HS</div>
          </div>
        </div>
      </div>

      {/* 1-Tap Roster Cards */}
      {loading ? (
        <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
          <span>Đang tải danh sách điểm danh ngày {selectedDate} từ PostgreSQL...</span>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-slate-400 text-sm">
          Lớp học này hiện chưa có học sinh nào trong CSDL.
        </div>
      ) : (
        <div className="space-y-3">
          {students.map((stu, idx) => {
            const isAlert = stu.status !== 'PRESENT';
            const parent = stu.parents?.[0];
            return (
              <div
                key={stu.studentId}
                className={`bg-white p-4 rounded-2xl border transition ${
                  stu.status === 'UNEXCUSED_ABSENCE'
                    ? 'border-rose-200 bg-rose-50/20'
                    : stu.status === 'EXCUSED_ABSENCE'
                    ? 'border-amber-200 bg-amber-50/20'
                    : stu.status === 'LATE'
                    ? 'border-indigo-200 bg-indigo-50/20'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 font-mono text-xs font-bold flex items-center justify-center">
                      {String(stu.rollNumber ?? idx + 1).padStart(2, '0')}
                    </div>
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 font-bold text-sm flex items-center justify-center border border-blue-100">
                      {stu.fullName.charAt(0)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{stu.fullName}</span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {stu.studentCode}
                        </span>
                        {stu.hasApprovedLeave && (
                          <span className="inline-flex items-center whitespace-nowrap text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                            Đã duyệt đơn nghỉ
                          </span>
                        )}
                        {stu.hasSavedRecord && (
                          <span className="inline-flex items-center whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            Đã lưu DB
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Phụ huynh:{' '}
                        {parent
                          ? `${parent.fullName} (${parent.relationship}) · ${parent.phone}`
                          : 'Chưa liên kết'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {STATUS_CONFIG.map((cfg) => {
                      const Icon = cfg.icon;
                      const active = stu.status === cfg.key;
                      return (
                        <button
                          key={cfg.key}
                          type="button"
                          onClick={() => updateStatus(stu.studentId, cfg.key)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition active:scale-95 ${
                            active ? cfg.activeClass : cfg.idleClass
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{cfg.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {isAlert && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-3">
                    <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                      Ghi chú gửi Phụ huynh:
                    </span>
                    <input
                      type="text"
                      placeholder="Nhập lý do vắng/muộn (tùy chọn)..."
                      value={stu.reason ?? ''}
                      onChange={(e) => updateReason(stu.studentId, e.target.value)}
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
