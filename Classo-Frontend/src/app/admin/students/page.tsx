'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Users,
  ShieldCheck,
  Plus,
  Search,
  Phone,
  Calendar,
  MapPin,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { apiFetchWithAuth } from '@/lib/api';

interface StudentItem {
  id: string;
  studentCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  className: string;
  address: string;
  parentName: string;
  parentPhone: string;
  parentRelationship: string;
  status: string;
}

const initialStudents: StudentItem[] = [
  {
    id: 's1',
    studentCode: 'HS2026-001',
    fullName: 'Trần Văn C',
    dateOfBirth: '15/05/2011',
    gender: 'Nam',
    className: '10A1',
    address: 'Quận Ba Đình, Hà Nội',
    parentName: 'Trần Văn B',
    parentPhone: '0900000004',
    parentRelationship: 'Bố',
    status: 'Đang học',
  },
  {
    id: 's2',
    studentCode: 'HS2026-002',
    fullName: 'Nguyễn Minh Anh',
    dateOfBirth: '20/08/2011',
    gender: 'Nữ',
    className: '10A1',
    address: 'Quận Tây Hồ, Hà Nội',
    parentName: 'Nguyễn Văn Hùng',
    parentPhone: '0912345678',
    parentRelationship: 'Bố',
    status: 'Đang học',
  },
  {
    id: 's3',
    studentCode: 'HS2026-003',
    fullName: 'Lê Hoàng Bảo',
    dateOfBirth: '03/11/2011',
    gender: 'Nam',
    className: '10A2',
    address: 'Quận Cầu Giấy, Hà Nội',
    parentName: 'Phạm Thị Lan',
    parentPhone: '0987654321',
    parentRelationship: 'Mẹ',
    status: 'Đang học',
  },
];

export default function StudentsPage() {
  const [students, setStudents] = useState<StudentItem[]>(initialStudents);
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Add Student Form
  const [studentCode, setStudentCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2011-01-01');
  const [gender, setGender] = useState('Nam');
  const [className, setClassName] = useState('10A1');
  const [address, setAddress] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [parentRelationship, setParentRelationship] = useState('Bố');
  const [isExporting, setIsExporting] = useState(false);

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      const res = await apiFetchWithAuth('/students/export');
      if (!res.ok) throw new Error('API chưa sẵn sàng');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `danh_sach_hoc_sinh_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      const bom = '\uFEFF';
      const header = 'STT,Mã HS,Họ và tên,Ngày sinh,Giới tính,Lớp,Địa chỉ,Phụ huynh,SĐT,Trạng thái\n';
      const rows = filteredStudents
        .map((s, idx) =>
          [
            idx + 1,
            s.studentCode,
            `"${s.fullName}"`,
            s.dateOfBirth,
            s.gender,
            s.className,
            `"${s.address}"`,
            `"${s.parentName} (${s.parentRelationship})"`,
            s.parentPhone,
            s.status,
          ].join(','),
        )
        .join('\n');
      const blob = new Blob([bom + header + rows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `danh_sach_hoc_sinh_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchClass = selectedClass === 'ALL' || s.className === selectedClass;
    const matchSearch =
      s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.studentCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.parentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.parentPhone.includes(searchQuery);
    return matchClass && matchSearch;
  });

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentCode.trim() || !fullName.trim()) return;
    const item: StudentItem = {
      id: Date.now().toString(),
      studentCode: studentCode.trim().toUpperCase(),
      fullName: fullName.trim(),
      dateOfBirth: dateOfBirth.split('-').reverse().join('/'),
      gender,
      className,
      address: address.trim() || 'Hà Nội',
      parentName: parentName.trim() || 'Chưa cập nhật',
      parentPhone: parentPhone.trim() || '—',
      parentRelationship,
      status: 'Đang học',
    };
    setStudents([item, ...students]);
    setIsModalOpen(false);
    setStudentCode('');
    setFullName('');
    setAddress('');
    setParentName('');
    setParentPhone('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Hồ Sơ Học Sinh & Phụ Huynh
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý lý lịch học sinh theo lớp và thông tin liên hệ phụ huynh (Bảo vệ theo Nghị định 13/2023/NĐ-CP).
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
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm học sinh mới</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng học sinh</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{students.length} học sinh</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Liên kết Phụ huynh</div>
            <div className="text-2xl font-bold text-emerald-600 mt-0.5">
              {students.filter((s) => s.parentPhone !== '—').length}/{students.length} hồ sơ
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Bảo mật trẻ em</div>
            <div className="text-sm font-bold text-indigo-700 mt-1">Nghị định 13/2023/NĐ-CP</div>
          </div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto">
          {['ALL', '10A1', '10A2', '10A3', '11A1'].map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                selectedClass === cls
                  ? cls === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cls === 'ALL' ? `Tất cả lớp (${students.length})` : `Lớp ${cls}`}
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
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>
      </div>

      {/* Students Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Học Sinh</th>
                <th className="py-3.5 px-6">Mã HS</th>
                <th className="py-3.5 px-6">Lớp</th>
                <th className="py-3.5 px-6">Ngày Sinh & Địa Chỉ</th>
                <th className="py-3.5 px-6">Phụ Huynh Liên Kết</th>
                <th className="py-3.5 px-6">Trạng Thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                    Không có học sinh nào khớp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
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
                        {s.className}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-xs text-slate-700 flex items-center gap-1.5">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {s.dateOfBirth}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {s.address}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-xs font-semibold text-slate-800">
                        {s.parentName}{' '}
                        <span className="text-[11px] font-normal text-slate-500">({s.parentRelationship})</span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {s.parentPhone}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add Student */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Thêm Hồ Sơ Học Sinh & Phụ Huynh</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleAddStudent} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã Học Sinh *</label>
                  <input
                    required
                    placeholder="HS2026-004"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Xếp vào Lớp</label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="10A1">10A1</option>
                    <option value="10A2">10A2</option>
                    <option value="10A3">10A3</option>
                    <option value="11A1">11A1</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên Học sinh *</label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày sinh</label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Giới tính</label>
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
                <div className="text-xs font-bold text-blue-700 mb-2">Thông tin Phụ huynh liên kết</div>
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
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold"
                >
                  Lưu Hồ Sơ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
