'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DoorOpen,
  Edit2,
  Loader2,
  Plus,
  School,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { AcademicYearInfo, apiJson } from '@/lib/api';

interface ClassItem {
  id: string;
  name: string;
  gradeLevel: number;
  roomNumber: string | null;
  academicYear?: { id: string; name: string };
  homeroomTeacher: {
    id: string;
    teacherCode: string;
    fullName: string;
    phone: string;
  } | null;
  studentCount: number;
}

interface TeacherOption {
  id: string;
  teacherCode: string;
  fullName: string;
  specialtySubject: string | null;
}

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [currentYear, setCurrentYear] = useState<AcademicYearInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [selectedGrade, setSelectedGrade] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formGradeLevel, setFormGradeLevel] = useState(1);
  const [formRoomNumber, setFormRoomNumber] = useState('');
  const [formTeacherId, setFormTeacherId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [year, clsList, teacherList] = await Promise.all([
        apiJson<AcademicYearInfo>('/academic-years/current'),
        apiJson<ClassItem[]>('/classes'),
        apiJson<TeacherOption[]>('/teachers'),
      ]);
      setCurrentYear(year);
      setClasses(clsList);
      setTeachers(teacherList);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setEditingClass(null);
    setFormName('');
    setFormGradeLevel(1);
    setFormRoomNumber('');
    setFormTeacherId('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: ClassItem) => {
    setEditingClass(item);
    setFormName(item.name);
    setFormGradeLevel(item.gradeLevel);
    setFormRoomNumber(item.roomNumber || '');
    setFormTeacherId(item.homeroomTeacher?.id || '');
    setIsModalOpen(true);
  };

  const handleSubmitClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    setSubmitting(true);
    setBanner(null);

    try {
      if (editingClass) {
        await apiJson(`/classes/${editingClass.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            name: formName.trim().toUpperCase(),
            gradeLevel: Number(formGradeLevel),
            roomNumber: formRoomNumber.trim() || undefined,
            homeroomTeacherId: formTeacherId || null,
          }),
        });
        setBanner({ type: 'ok', text: `Đã cập nhật lớp ${formName.toUpperCase()} trong CSDL!` });
      } else {
        if (!currentYear?.id) {
          throw new Error('Chưa có niên khóa hiện tại. Vui lòng tạo niên khóa trong mục Cài đặt.');
        }
        await apiJson('/classes', {
          method: 'POST',
          body: JSON.stringify({
            name: formName.trim().toUpperCase(),
            gradeLevel: Number(formGradeLevel),
            roomNumber: formRoomNumber.trim() || undefined,
            academicYearId: currentYear.id,
            homeroomTeacherId: formTeacherId || undefined,
          }),
        });
        setBanner({ type: 'ok', text: `Đã tạo lớp ${formName.toUpperCase()} vào PostgreSQL!` });
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (item: ClassItem) => {
    if (!window.confirm(`Xác nhận xóa lớp ${item.name} khỏi cơ sở dữ liệu?`)) return;
    setBanner(null);
    try {
      const res = await apiJson<{ message?: string }>(`/classes/${item.id}`, {
        method: 'DELETE',
      });
      setBanner({ type: 'ok', text: res?.message || `Đã xóa lớp ${item.name} thành công!` });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const filteredClasses = classes.filter((c) => {
    const matchGrade = selectedGrade === 'ALL' || c.gradeLevel === selectedGrade;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.roomNumber?.toLowerCase().includes(q) ?? false) ||
      (c.homeroomTeacher?.fullName.toLowerCase().includes(q) ?? false);
    return matchGrade && matchSearch;
  });

  const totalClasses = classes.length;
  const unassignedClasses = classes.filter((c) => !c.homeroomTeacher).length;
  const totalStudents = classes.reduce((sum, c) => sum + c.studentCount, 0);
  const gradeLevels = Array.from(new Set([1, 2, 3, 4, 5, ...classes.map((c) => c.gradeLevel)])).sort(
    (a, b) => a - b,
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Header & Quick Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Danh Sách Lớp Học</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý cơ cấu khối lớp, phòng học và phân công giáo viên chủ nhiệm
            {currentYear ? ` niên khóa ${currentYear.name}` : ''} từ PostgreSQL.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm lớp học mới</span>
        </button>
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
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="font-medium">{banner.text}</span>
        </div>
      )}

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <School className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tổng số lớp
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{totalClasses} lớp</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tổng sĩ số học sinh
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{totalStudents} học sinh</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Lớp chưa có GVCN
            </div>
            <div className="text-2xl font-bold text-amber-600 mt-0.5">{unassignedClasses} lớp</div>
          </div>
        </div>
      </div>

      {/* 3. Filter Bar & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setSelectedGrade('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              selectedGrade === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tất cả khối ({classes.length})
          </button>
          {gradeLevels.map((grade) => {
            const count = classes.filter((c) => c.gradeLevel === grade).length;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => setSelectedGrade(grade)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  selectedGrade === grade
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Khối {grade} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tên lớp, phòng, GV..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
        </div>
      </div>

      {/* 4. Classes Data Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang tải danh sách lớp từ cơ sở dữ liệu...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Tên Lớp</th>
                  <th className="py-3.5 px-6">Khối</th>
                  <th className="py-3.5 px-6">Phòng Học</th>
                  <th className="py-3.5 px-6">Giáo Viên Chủ Nhiệm</th>
                  <th className="py-3.5 px-6 text-center">Sĩ Số</th>
                  <th className="py-3.5 px-6 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                      Không tìm thấy lớp học nào trong cơ sở dữ liệu.
                    </td>
                  </tr>
                ) : (
                  filteredClasses.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition group">
                      <td className="py-4 px-6 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 font-extrabold flex items-center justify-center text-sm border border-blue-100">
                            {item.name}
                          </span>
                          <span>{item.name}</span>
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                          Khối {item.gradeLevel}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-slate-600">
                        <div className="flex items-center gap-1.5 text-xs">
                          <DoorOpen className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.roomNumber || 'Chưa xếp phòng'}</span>
                        </div>
                      </td>

                      <td className="py-4 px-6">
                        {item.homeroomTeacher ? (
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
                              {item.homeroomTeacher.fullName.charAt(0)}
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-slate-900">
                                {item.homeroomTeacher.fullName}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {item.homeroomTeacher.phone}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="whitespace-nowrap inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-medium border border-amber-200">
                            <AlertCircle className="w-3 h-3" />
                            Chưa phân công GVCN
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-center">
                        <span className="font-bold text-slate-800 text-xs px-2.5 py-1 rounded-lg bg-slate-100">
                          {item.studentCount} HS
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Chỉnh sửa lớp"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClass(item)}
                            title="Xóa lớp"
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Modal Thêm / Chỉnh sửa Lớp */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">
                {editingClass ? `Chỉnh Sửa Lớp ${editingClass.name}` : 'Thêm Lớp Học Mới'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmitClass} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên lớp học <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: 10A4, 11A2..."
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
                <select
                  value={formGradeLevel}
                  onChange={(e) => setFormGradeLevel(Number(e.target.value))}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value={1}>Khối 1</option>
                  <option value={2}>Khối 2</option>
                  <option value={3}>Khối 3</option>
                  <option value={4}>Khối 4</option>
                  <option value={5}>Khối 5</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phòng học</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Phòng A204"
                  value={formRoomNumber}
                  onChange={(e) => setFormRoomNumber(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giáo viên chủ nhiệm (từ CSDL)
                </label>
                <select
                  value={formTeacherId}
                  onChange={(e) => setFormTeacherId(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                >
                  <option value="">-- Chưa gán GVCN --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName} ({t.teacherCode}
                      {t.specialtySubject ? ` · ${t.specialtySubject}` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingClass ? 'Lưu Thay Đổi' : 'Tạo Lớp Học'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
