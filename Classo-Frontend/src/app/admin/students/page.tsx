'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  Edit2,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { apiFetchWithAuth, apiJson } from '@/lib/api';

interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  address: string | null;
  status: string;
  currentClass: { id: string; name: string; gradeLevel: number } | null;
  rollNumber: number | null;
  parents: Array<{
    id: string;
    fullName: string;
    phone: string;
    relationship: string;
    isPrimaryContact: boolean;
  }>;
}

interface ClassOption {
  id: string;
  name: string;
  gradeLevel: number;
}

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [selectedClassId, setSelectedClassId] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [studentCode, setStudentCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2011-01-01');
  const [gender, setGender] = useState('Nam');
  const [classId, setClassId] = useState('');
  const [address, setAddress] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentRelationship, setParentRelationship] = useState('Bố');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [stuList, clsList] = await Promise.all([
        apiJson<StudentRecord[]>('/students'),
        apiJson<ClassOption[]>('/classes'),
      ]);
      setStudents(stuList);
      setClasses(clsList);
      if (clsList.length > 0 && !classId) {
        setClassId(clsList[0].id);
      }
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleExportExcel = async () => {
    setIsExporting(true);
    setBanner(null);
    try {
      const query = selectedClassId !== 'ALL' ? `?classId=${selectedClassId}` : '';
      const res = await apiFetchWithAuth(`/students/export${query}`);
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        throw new Error(errJson?.message || 'Không thể xuất file Excel từ Backend');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `danh_sach_hoc_sinh_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      setBanner({ type: 'ok', text: 'Đã xuất danh sách học sinh (.xlsx) & ghi nhận vào Audit Log!' });
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setIsExporting(false);
    }
  };

  const openAddModal = () => {
    setEditingStudent(null);
    setStudentCode('');
    setFullName('');
    setDateOfBirth('2011-05-15');
    setGender('Nam');
    setClassId(classes[0]?.id || '');
    setAddress('');
    setParentName('');
    setParentPhone('');
    setParentRelationship('Bố');
    setIsModalOpen(true);
  };

  const openEditModal = (s: StudentRecord) => {
    const primaryParent = s.parents[0];
    setEditingStudent(s);
    setStudentCode(s.studentCode);
    setFullName(s.fullName);
    setDateOfBirth(s.dateOfBirth ? s.dateOfBirth.slice(0, 10) : '2011-05-15');
    setGender(s.gender || 'Nam');
    setClassId(s.currentClass?.id || '');
    setAddress(s.address || '');
    setParentName(primaryParent?.fullName || '');
    setParentPhone(primaryParent?.phone || '');
    setParentRelationship(primaryParent?.relationship || 'Bố');
    setIsModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || (!editingStudent && !studentCode.trim())) return;
    setSubmitting(true);
    setBanner(null);

    try {
      if (editingStudent) {
        await apiJson(`/students/${editingStudent.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: fullName.trim(),
            dateOfBirth,
            gender,
            address: address.trim() || undefined,
            classId: classId || undefined,
            parentFullName: parentName.trim() || undefined,
            parentPhone: parentPhone.trim() || undefined,
            parentRelationship: parentRelationship || undefined,
          }),
        });
        setBanner({ type: 'ok', text: `Đã cập nhật hồ sơ học sinh ${fullName.trim()}!` });
      } else {
        await apiJson('/students', {
          method: 'POST',
          body: JSON.stringify({
            studentCode: studentCode.trim().toUpperCase(),
            fullName: fullName.trim(),
            dateOfBirth,
            gender,
            address: address.trim() || undefined,
            classId: classId || undefined,
            parentFullName: parentName.trim() || undefined,
            parentPhone: parentPhone.trim() || undefined,
            parentRelationship: parentRelationship || undefined,
          }),
        });
        setBanner({ type: 'ok', text: `Đã lưu hồ sơ học sinh ${fullName.trim()} vào PostgreSQL!` });
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (s: StudentRecord) => {
    if (!window.confirm(`Xác nhận xóa hồ sơ học sinh ${s.fullName} (${s.studentCode})?`)) return;
    setBanner(null);
    try {
      const res = await apiJson<{ message?: string }>(`/students/${s.id}`, {
        method: 'DELETE',
      });
      setBanner({ type: 'ok', text: res?.message || 'Đã xóa hồ sơ học sinh!' });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchClass = selectedClassId === 'ALL' || s.currentClass?.id === selectedClassId;
    const q = searchQuery.toLowerCase();
    const primaryParent = s.parents[0];
    const matchSearch =
      !q ||
      s.fullName.toLowerCase().includes(q) ||
      s.studentCode.toLowerCase().includes(q) ||
      (primaryParent?.fullName.toLowerCase().includes(q) ?? false) ||
      (primaryParent?.phone.includes(q) ?? false);
    return matchClass && matchSearch;
  });

  const linkedParentCount = students.filter((s) => s.parents.length > 0).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Hồ Sơ Học Sinh &amp; Phụ Huynh
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý lý lịch học sinh từ PostgreSQL và thông tin phụ huynh liên kết (Nghị định 13/2023/NĐ-CP).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-sm font-semibold shadow-xs transition"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>{isExporting ? 'Đang xuất...' : 'Export Excel'}</span>
          </button>

          <Link
            href="/admin/students/import"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Import Excel</span>
          </Link>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm học sinh mới</span>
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
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="font-medium">{banner.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tổng học sinh
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {students.length} học sinh
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Liên kết Phụ huynh
            </div>
            <div className="text-2xl font-bold text-emerald-600 mt-0.5">
              {linkedParentCount}/{students.length} hồ sơ
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Bảo mật trẻ em
            </div>
            <div className="text-sm font-bold text-indigo-700 mt-1">Nghị định 13/2023/NĐ-CP</div>
          </div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedClassId('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              selectedClassId === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tất cả lớp ({students.length})
          </button>
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                selectedClassId === cls.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Lớp {cls.name}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm mã HS, họ tên, SĐT phụ huynh..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>Đang tải hồ sơ học sinh từ PostgreSQL...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Học Sinh</th>
                  <th className="py-3.5 px-6">Mã HS</th>
                  <th className="py-3.5 px-6">Lớp</th>
                  <th className="py-3.5 px-6">Ngày Sinh &amp; Địa Chỉ</th>
                  <th className="py-3.5 px-6">Phụ Huynh Liên Kết</th>
                  <th className="py-3.5 px-6">Trạng Thái</th>
                  <th className="py-3.5 px-6 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 text-sm">
                      Không có học sinh nào khớp với bộ lọc hiện tại.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const parent = s.parents[0];
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60 transition">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center justify-center text-xs border border-indigo-100">
                              {s.fullName.charAt(0)}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900">{s.fullName}</div>
                              <div className="text-[11px] text-slate-400">{s.gender}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-semibold">
                            {s.studentCode}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs">
                            {s.currentClass?.name || 'Chưa xếp lớp'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-xs text-slate-700 flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {new Date(s.dateOfBirth).toLocaleDateString('vi-VN')}
                          </div>
                          {s.address && (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              {s.address}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          {parent ? (
                            <>
                              <div className="text-xs font-semibold text-slate-800">
                                {parent.fullName}{' '}
                                <span className="text-[11px] font-normal text-slate-500">
                                  ({parent.relationship})
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3 text-slate-400" />
                                {parent.phone}
                              </div>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">Chưa liên kết PH</span>
                          )}
                        </td>
                        <td className="py-4 px-6">
                          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                            {s.status === 'STUDYING' ? 'Đang học' : s.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(s)}
                              title="Chỉnh sửa hồ sơ"
                              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s)}
                              title="Xóa hồ sơ"
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Add / Edit Student */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">
                {editingStudent
                  ? `Chỉnh Sửa Hồ Sơ — ${editingStudent.studentCode}`
                  : 'Thêm Hồ Sơ Học Sinh & Phụ Huynh'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mã Học Sinh *
                  </label>
                  <input
                    required
                    disabled={Boolean(editingStudent)}
                    placeholder="HS2026-006"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Xếp vào Lớp
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="">-- Chưa xếp lớp --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        Lớp {c.name} (Khối {c.gradeLevel})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên Học sinh *
                </label>
                <input
                  required
                  placeholder="Phạm Gia Huy"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ngày sinh
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Giới tính
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ</label>
                <input
                  placeholder="Quận Đống Đa, Hà Nội"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="border-t border-slate-100 pt-3">
                <div className="text-xs font-bold text-blue-700 mb-2">
                  Thông tin Phụ huynh liên kết (Tự tạo tài khoản PH nếu chưa có)
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    placeholder="Họ tên phụ huynh"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                  <input
                    placeholder="SĐT phụ huynh"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
                  />
                  <select
                    value={parentRelationship}
                    onChange={(e) => setParentRelationship(e.target.value)}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
                  >
                    <option value="Bố">Bố</option>
                    <option value="Mẹ">Mẹ</option>
                    <option value="Người giám hộ">Giám hộ</option>
                  </select>
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingStudent ? 'Lưu Thay Đổi' : 'Lưu Hồ Sơ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
