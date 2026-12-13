'use client';

import React, { useState } from 'react';
import {
  Users,
  BookOpen,
  UserCheck,
  Plus,
  Search,
  Phone,
  Mail,
  Trash2,
  ClipboardList,
} from 'lucide-react';

interface TeacherItem {
  id: string;
  teacherCode: string;
  fullName: string;
  phone: string;
  email: string;
  specialtySubject: string;
  qualification: string;
  homeroomClass: string | null;
}

interface AssignmentItem {
  id: string;
  className: string;
  subjectName: string;
  teacherName: string;
  teacherCode: string;
}

const initialTeachers: TeacherItem[] = [
  {
    id: 't1',
    teacherCode: 'GV-TOAN-01',
    fullName: 'Nguyễn Văn A',
    phone: '0900000003',
    email: 'nguyenvana@chuvanan.edu.vn',
    specialtySubject: 'Toán học',
    qualification: 'Thạc sĩ Sư phạm Toán',
    homeroomClass: '10A1',
  },
  {
    id: 't2',
    teacherCode: 'GV-VAN-02',
    fullName: 'Trần Thị B',
    phone: '0900000010',
    email: 'tranthib@chuvanan.edu.vn',
    specialtySubject: 'Ngữ Văn',
    qualification: 'Cử nhân Sư phạm Ngữ Văn',
    homeroomClass: null,
  },
  {
    id: 't3',
    teacherCode: 'GV-ANH-03',
    fullName: 'Lê Văn C',
    phone: '0900000011',
    email: 'levanc@chuvanan.edu.vn',
    specialtySubject: 'Tiếng Anh',
    qualification: 'Thạc sĩ Ngôn ngữ Anh',
    homeroomClass: null,
  },
];

const initialAssignments: AssignmentItem[] = [
  { id: 'a1', className: '10A1', subjectName: 'Toán học', teacherName: 'Nguyễn Văn A', teacherCode: 'GV-TOAN-01' },
  { id: 'a2', className: '10A1', subjectName: 'Ngữ Văn', teacherName: 'Trần Thị B', teacherCode: 'GV-VAN-02' },
  { id: 'a3', className: '10A1', subjectName: 'Tiếng Anh', teacherName: 'Lê Văn C', teacherCode: 'GV-ANH-03' },
  { id: 'a4', className: '10A2', subjectName: 'Toán học', teacherName: 'Nguyễn Văn A', teacherCode: 'GV-TOAN-01' },
];

export default function TeachersPage() {
  const [activeTab, setActiveTab] = useState<'list' | 'matrix'>('list');
  const [teachers, setTeachers] = useState<TeacherItem[]>(initialTeachers);
  const [assignments, setAssignments] = useState<AssignmentItem[]>(initialAssignments);
  const [searchQuery, setSearchQuery] = useState('');
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);

  // Add Teacher form
  const [fullName, setFullName] = useState('');
  const [teacherCode, setTeacherCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialtySubject, setSpecialtySubject] = useState('Toán học');
  const [qualification, setQualification] = useState('');

  // Add Assignment form
  const [assignClass, setAssignClass] = useState('10A2');
  const [assignSubject, setAssignSubject] = useState('Ngữ Văn');
  const [assignTeacherId, setAssignTeacherId] = useState('t2');

  const filteredTeachers = teachers.filter(
    (t) =>
      t.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.teacherCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.specialtySubject.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleAddTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !teacherCode.trim() || !phone.trim()) return;
    const item: TeacherItem = {
      id: Date.now().toString(),
      teacherCode: teacherCode.trim().toUpperCase(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim() || `${teacherCode.toLowerCase()}@chuvanan.edu.vn`,
      specialtySubject,
      qualification: qualification.trim() || 'Cử nhân Sư phạm',
      homeroomClass: null,
    };
    setTeachers([item, ...teachers]);
    setIsTeacherModalOpen(false);
    setFullName('');
    setTeacherCode('');
    setPhone('');
    setEmail('');
    setQualification('');
  };

  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    const t = teachers.find((x) => x.id === assignTeacherId);
    if (!t) return;
    const exists = assignments.some(
      (a) => a.className === assignClass && a.subjectName === assignSubject && a.teacherCode === t.teacherCode,
    );
    if (exists) return;

    setAssignments([
      {
        id: Date.now().toString(),
        className: assignClass,
        subjectName: assignSubject,
        teacherName: t.fullName,
        teacherCode: t.teacherCode,
      },
      ...assignments,
    ]);
  };

  const handleDeleteAssignment = (id: string) => {
    setAssignments(assignments.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Giáo Viên & Ma Trận Phân Công
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý đội ngũ giáo viên bộ môn, chủ nhiệm và phân công giảng dạy theo từng lớp.
          </p>
        </div>

        <button
          onClick={() => setIsTeacherModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm giáo viên mới</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng số giáo viên</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{teachers.length} giáo viên</div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Đang làm GVCN</div>
            <div className="text-2xl font-bold text-emerald-600 mt-0.5">
              {teachers.filter((t) => t.homeroomClass).length} giáo viên
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Lượt phân công dạy</div>
            <div className="text-2xl font-bold text-indigo-600 mt-0.5">{assignments.length} phân công</div>
          </div>
        </div>
      </div>

      {/* Switch Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Danh sách Giáo viên ({teachers.length})
          </button>
          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'matrix' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Ma trận Phân công Giảng dạy ({assignments.length})
          </button>
        </div>

        {activeTab === 'list' && (
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm theo tên, mã GV, bộ môn..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
        )}
      </div>

      {/* Tab 1: Teacher List */}
      {activeTab === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Giáo Viên</th>
                  <th className="py-3.5 px-6">Mã GV</th>
                  <th className="py-3.5 px-6">Bộ Môn & Trình Độ</th>
                  <th className="py-3.5 px-6">Liên Hệ</th>
                  <th className="py-3.5 px-6">Chủ Nhiệm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-4 px-6 font-semibold text-slate-900">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 font-bold flex items-center justify-center text-xs border border-blue-100">
                          {t.fullName.charAt(0)}
                        </div>
                        <span>{t.fullName}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-mono font-semibold">
                        {t.teacherCode}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                        {t.specialtySubject}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{t.qualification}</div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-xs text-slate-700 flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {t.phone}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3 h-3 text-slate-400" />
                        {t.email}
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      {t.homeroomClass ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                          GVCN Lớp {t.homeroomClass}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Giáo viên bộ môn</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Tab 2: Assignment Matrix */
        <div className="space-y-4">
          <form
            onSubmit={handleAddAssignment}
            className="bg-white p-5 rounded-2xl border border-slate-200/80 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn Lớp học</label>
              <select
                value={assignClass}
                onChange={(e) => setAssignClass(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                <option value="10A1">Lớp 10A1</option>
                <option value="10A2">Lớp 10A2</option>
                <option value="10A3">Lớp 10A3</option>
                <option value="11A1">Lớp 11A1</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Chọn Môn học</label>
              <select
                value={assignSubject}
                onChange={(e) => setAssignSubject(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                <option value="Toán học">Toán học</option>
                <option value="Ngữ Văn">Ngữ Văn</option>
                <option value="Tiếng Anh">Tiếng Anh</option>
                <option value="Vật Lý">Vật Lý</option>
                <option value="Hóa Học">Hóa Học</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Giáo viên phụ trách</label>
              <select
                value={assignTeacherId}
                onChange={(e) => setAssignTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.specialtySubject})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition"
            >
              + Gán phân công
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Lớp</th>
                  <th className="py-3.5 px-6">Môn Học</th>
                  <th className="py-3.5 px-6">Giáo Viên Phụ Trách</th>
                  <th className="py-3.5 px-6 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3.5 px-6">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs">
                        {a.className}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 font-semibold text-slate-800">{a.subjectName}</td>
                    <td className="py-3.5 px-6 text-slate-700">
                      <span className="font-semibold">{a.teacherName}</span>{' '}
                      <span className="text-xs text-slate-400">({a.teacherCode})</span>
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => handleDeleteAssignment(a.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Add Teacher */}
      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">Thêm Hồ Sơ Giáo Viên</h3>
              <button
                onClick={() => setIsTeacherModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleAddTeacher} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã GV *</label>
                  <input
                    required
                    placeholder="GV-LY-04"
                    value={teacherCode}
                    onChange={(e) => setTeacherCode(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Số điện thoại *</label>
                  <input
                    required
                    placeholder="0900000012"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  required
                  placeholder="Phạm Minh Đức"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chuyên môn</label>
                  <select
                    value={specialtySubject}
                    onChange={(e) => setSpecialtySubject(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
                  >
                    <option value="Toán học">Toán học</option>
                    <option value="Ngữ Văn">Ngữ Văn</option>
                    <option value="Tiếng Anh">Tiếng Anh</option>
                    <option value="Vật Lý">Vật Lý</option>
                    <option value="Hóa Học">Hóa Học</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Trình độ</label>
                  <input
                    placeholder="Thạc sĩ / Cử nhân"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  placeholder="giaovien@chuvanan.edu.vn"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsTeacherModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold"
                >
                  Lưu Giáo Viên
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
