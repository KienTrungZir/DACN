'use client';

import React, { useState } from 'react';
import {
  School,
  Users,
  AlertCircle,
  Plus,
  Search,
  CheckCircle2,
  Edit2,
  Trash2,
  UserCheck,
  DoorOpen,
  Filter,
} from 'lucide-react';

interface ClassItem {
  id: string;
  name: string;
  gradeLevel: number;
  roomNumber: string;
  homeroomTeacher: {
    fullName: string;
    phone: string;
  } | null;
  studentCount: number;
}

const initialClasses: ClassItem[] = [
  {
    id: '1',
    name: '10A1',
    gradeLevel: 10,
    roomNumber: 'Phòng A201',
    homeroomTeacher: { fullName: 'Nguyễn Văn A', phone: '0900000003' },
    studentCount: 1,
  },
  {
    id: '2',
    name: '10A2',
    gradeLevel: 10,
    roomNumber: 'Phòng A202',
    homeroomTeacher: null,
    studentCount: 0,
  },
  {
    id: '3',
    name: '10A3',
    gradeLevel: 10,
    roomNumber: 'Phòng A203',
    homeroomTeacher: null,
    studentCount: 0,
  },
  {
    id: '4',
    name: '11A1',
    gradeLevel: 11,
    roomNumber: 'Phòng B101',
    homeroomTeacher: null,
    studentCount: 0,
  },
];

export default function ClassesPage() {
  const [classes, setClasses] = useState<ClassItem[]>(initialClasses);
  const [selectedGrade, setSelectedGrade] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [newClassName, setNewClassName] = useState('');
  const [newGradeLevel, setNewGradeLevel] = useState(10);
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newTeacherName, setNewTeacherName] = useState('');

  // Lọc dữ liệu
  const filteredClasses = classes.filter((c) => {
    const matchGrade = selectedGrade === 'ALL' || c.gradeLevel === selectedGrade;
    const matchSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.roomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.homeroomTeacher?.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    return matchGrade && matchSearch;
  });

  // Xử lý thêm lớp mới
  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;

    const newClass: ClassItem = {
      id: Date.now().toString(),
      name: newClassName.trim().toUpperCase(),
      gradeLevel: Number(newGradeLevel),
      roomNumber: newRoomNumber.trim() || `Phòng ${newClassName}`,
      homeroomTeacher: newTeacherName ? { fullName: newTeacherName, phone: '09xxxxxxx' } : null,
      studentCount: 0,
    };

    setClasses([newClass, ...classes]);
    setIsModalOpen(false);
    setNewClassName('');
    setNewRoomNumber('');
    setNewTeacherName('');
  };

  const totalClasses = classes.length;
  const unassignedClasses = classes.filter((c) => !c.homeroomTeacher).length;
  const totalStudents = classes.reduce((sum, c) => sum + c.studentCount, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Header & Quick Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Danh Sách Lớp Học</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý cơ cấu khối lớp, phòng học và phân công giáo viên chủ nhiệm niên khóa 2026-2027.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition hover:shadow active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm lớp học mới</span>
        </button>
      </div>

      {/* 2. KPI Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <School className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng số lớp</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{totalClasses} lớp</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng sĩ số học sinh</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{totalStudents} học sinh</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lớp chưa có GVCN</div>
            <div className="text-2xl font-bold text-amber-600 mt-0.5">{unassignedClasses} lớp</div>
          </div>
        </div>
      </div>

      {/* 3. Filter Bar & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Grade Tabs */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => setSelectedGrade('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
              selectedGrade === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tất cả khối ({classes.length})
          </button>
          {[10, 11, 12].map((grade) => {
            const count = classes.filter((c) => c.gradeLevel === grade).length;
            return (
              <button
                key={grade}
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

        {/* Search Input */}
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
                    Không tìm thấy lớp học nào phù hợp với bộ lọc.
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
                            <div className="text-[11px] text-slate-400">{item.homeroomTeacher.phone}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-medium border border-amber-200">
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
                          title="Chỉnh sửa"
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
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
      </div>

      {/* 5. Modal Thêm Lớp Mới */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Thêm Lớp Học Mới</h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAddClass} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên lớp học <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ví dụ: 10A4, 11A2..."
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
                <select
                  value={newGradeLevel}
                  onChange={(e) => setNewGradeLevel(Number(e.target.value))}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition bg-white"
                >
                  <option value={10}>Khối 10</option>
                  <option value={11}>Khối 11</option>
                  <option value={12}>Khối 12</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phòng học</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Phòng A204"
                  value={newRoomNumber}
                  onChange={(e) => setNewRoomNumber(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giáo viên chủ nhiệm (tùy chọn)
                </label>
                <select
                  value={newTeacherName}
                  onChange={(e) => setNewTeacherName(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition bg-white"
                >
                  <option value="">-- Chưa gán GVCN --</option>
                  <option value="Nguyễn Văn A">Thầy Nguyễn Văn A (Toán)</option>
                  <option value="Trần Thị B">Cô Trần Thị B (Ngữ Văn)</option>
                  <option value="Lê Văn C">Thầy Lê Văn C (Tiếng Anh)</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold hover:bg-slate-50 transition"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  Tạo Lớp Học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
