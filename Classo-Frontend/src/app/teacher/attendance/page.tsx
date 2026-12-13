'use client';

import React, { useEffect, useState } from 'react';
import {
  BellRing,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  FileText,
  Save,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { apiFetchWithAuth } from '@/lib/api';
import { loadDemoLeaves } from '@/lib/demo-sync';

type AttendanceStatus = 'PRESENT' | 'EXCUSED_ABSENCE' | 'UNEXCUSED_ABSENCE' | 'LATE';

interface RosterStudent {
  studentId: string;
  rollNumber: number;
  studentCode: string;
  fullName: string;
  status: AttendanceStatus;
  reason: string;
  hasApprovedLeave?: boolean;
  parentName: string;
  parentPhone: string;
}

const DEMO_ROSTER: Record<string, RosterStudent[]> = {
  '10A1': [
    {
      studentId: 'stu-1',
      rollNumber: 1,
      studentCode: 'HS2026-001',
      fullName: 'Trần Văn C',
      status: 'PRESENT',
      reason: '',
      parentName: 'Trần Văn B (Bố)',
      parentPhone: '0900000004',
    },
    {
      studentId: 'stu-2',
      rollNumber: 2,
      studentCode: 'HS2026-002',
      fullName: 'Nguyễn Minh Anh',
      status: 'EXCUSED_ABSENCE',
      reason: 'Có đơn xin nghỉ: Sốt nhẹ, gia đình xin nghỉ 1 ngày',
      hasApprovedLeave: true,
      parentName: 'Nguyễn Văn Hùng (Bố)',
      parentPhone: '0912345678',
    },
    {
      studentId: 'stu-3',
      rollNumber: 3,
      studentCode: 'HS2026-003',
      fullName: 'Lê Hoàng Bảo',
      status: 'PRESENT',
      reason: '',
      parentName: 'Phạm Thị Lan (Mẹ)',
      parentPhone: '0987654321',
    },
    {
      studentId: 'stu-4',
      rollNumber: 4,
      studentCode: 'HS2026-004',
      fullName: 'Phạm Thảo Vy',
      status: 'LATE',
      reason: 'Kẹt xe đầu giờ',
      parentName: 'Lê Thị Hoa (Mẹ)',
      parentPhone: '0912345602',
    },
    {
      studentId: 'stu-5',
      rollNumber: 5,
      studentCode: 'HS2026-005',
      fullName: 'Đỗ Tuấn Kiệt',
      status: 'PRESENT',
      reason: '',
      parentName: 'Đỗ Minh Hải (Bố)',
      parentPhone: '0912345604',
    },
  ],
  '10A2': [
    {
      studentId: 'stu-6',
      rollNumber: 1,
      studentCode: 'HS2026-006',
      fullName: 'Vũ Bảo Ngọc',
      status: 'PRESENT',
      reason: '',
      parentName: 'Vũ Mạnh Dũng (Bố)',
      parentPhone: '0912345603',
    },
    {
      studentId: 'stu-7',
      rollNumber: 2,
      studentCode: 'HS2026-007',
      fullName: 'Hoàng Gia Huy',
      status: 'PRESENT',
      reason: '',
      parentName: 'Hoàng Minh (Bố)',
      parentPhone: '0912345699',
    },
  ],
};

const STORAGE_KEY = 'classo_demo_attendance_sync';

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
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
    icon: Check,
  },
  {
    key: 'EXCUSED_ABSENCE',
    label: 'Vắng phép',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-700',
    icon: FileText,
  },
  {
    key: 'UNEXCUSED_ABSENCE',
    label: 'Không phép',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700',
    icon: X,
  },
  {
    key: 'LATE',
    label: 'Đi muộn',
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-700',
    icon: Clock,
  },
];

export default function TeacherAttendancePage() {
  const [selectedClass, setSelectedClass] = useState<'10A1' | '10A2'>('10A1');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<RosterStudent[]>(DEMO_ROSTER['10A1']);
  const [isSaving, setIsSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  useEffect(() => {
    const base = DEMO_ROSTER[selectedClass] || [];
    const approved = loadDemoLeaves().filter((l) => l.status === 'APPROVED');
    const merged = base.map((stu) => {
      const match = approved.find((l) => l.studentCode === stu.studentCode);
      if (match) {
        return {
          ...stu,
          status: 'EXCUSED_ABSENCE' as AttendanceStatus,
          hasApprovedLeave: true,
          reason: `Có đơn xin nghỉ đã duyệt: ${match.reason}`,
        };
      }
      return stu;
    });
    setStudents(merged);
    setSaveBanner(null);
  }, [selectedClass]);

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
    setIsSaving(true);
    setSaveBanner(null);

    const absentOrLate = students.filter((s) => s.status !== 'PRESENT');

    // Lưu đồng bộ local để test trực tiếp sang Cổng Phụ Huynh (/parent)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          className: selectedClass,
          date: selectedDate,
          updatedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          students,
        }),
      );
    }

    try {
      // Thử gửi lên Backend API nếu Docker + Backend đang chạy
      const res = await apiFetchWithAuth(`/attendance/class/${selectedClass}/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: selectedDate,
          records: students.map((s) => ({
            studentId: s.studentId,
            status: s.status,
            reason: s.reason || undefined,
          })),
        }),
      });
      if (res.ok) {
        setSaveBanner(
          `Đã lưu điểm danh lớp ${selectedClass} lên PostgreSQL & phát ${absentOrLate.length} thông báo realtime tới Phụ huynh!`,
        );
        return;
      }
    } catch {
      // Fallback sang thông báo demo offline khi chưa bật Docker
    } finally {
      setIsSaving(false);
    }

    setSaveBanner(
      `Đã lưu điểm danh lớp ${selectedClass} (${students.length} HS) và giả lập gửi ${absentOrLate.length} cảnh báo tức thì tới Phụ huynh! (Mở "Cổng Phụ Huynh" bên trái để kiểm tra trạng thái của Trần Văn C).`,
    );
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
              Lớp học
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value as '10A1' | '10A2')}
              className="px-3.5 py-2 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 bg-slate-50"
            >
              <option value="10A1">Lớp 10A1 (Chủ nhiệm)</option>
              <option value="10A2">Lớp 10A2 (Bộ môn)</option>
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
            disabled={isSaving}
            onClick={handleSaveAttendance}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-semibold shadow-sm transition active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Đang lưu...' : 'Lưu & Báo Phụ huynh'}</span>
          </button>
        </div>
      </div>

      {/* Live Save Banner */}
      {saveBanner && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center gap-3">
          <BellRing className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-medium">{saveBanner}</span>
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
      <div className="space-y-3">
        {students.map((stu) => {
          const isAlert = stu.status !== 'PRESENT';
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
                    {String(stu.rollNumber).padStart(2, '0')}
                  </div>
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-700 font-bold text-sm flex items-center justify-center border border-blue-100">
                    {stu.fullName.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{stu.fullName}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {stu.studentCode}
                      </span>
                      {stu.hasApprovedLeave && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                          Đã duyệt đơn nghỉ
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Phụ huynh: {stu.parentName} · {stu.parentPhone}
                    </div>
                  </div>
                </div>

                {/* 4 1-Tap Status Buttons */}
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
                    value={stu.reason}
                    onChange={(e) => updateReason(stu.studentId, e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
