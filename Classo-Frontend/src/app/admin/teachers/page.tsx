'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Edit2,
  Loader2,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface TeacherItem {
  id: string;
  teacherCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  specialtySubject: string | null;
  qualification: string | null;
  homeroomClass: { id: string; name: string; gradeLevel: number } | null;
}

interface ClassOption {
  id: string;
  name: string;
  gradeLevel: number;
}

interface SubjectOption {
  id: string;
  name: string;
  code: string;
  gradeLevel: number;
}

interface AssignmentItem {
  id: string;
  class: { id: string; name: string; gradeLevel: number };
  subject: { id: string; name: string; code: string };
  teacher: { id: string; teacherCode: string; fullName: string; phone: string };
}

export default function TeachersPage() {
  const [activeTab, setActiveTab] = useState<'list' | 'matrix'>('list');
  const [teachers, setTeachers] = useState<TeacherItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');

  // Teacher Create / Edit Modal
  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<TeacherItem | null>(null);
  const [fullName, setFullName] = useState('');
  const [teacherCode, setTeacherCode] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [specialtySubject, setSpecialtySubject] = useState('');
  const [qualification, setQualification] = useState('');

  // Assignment form (UUIDs from DB)
  const [assignClassId, setAssignClassId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [assignTeacherId, setAssignTeacherId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tList, aList, cList, sList] = await Promise.all([
        apiJson<TeacherItem[]>('/teachers'),
        apiJson<AssignmentItem[]>('/assignments'),
        apiJson<ClassOption[]>('/classes'),
        apiJson<SubjectOption[]>('/subjects'),
      ]);
      setTeachers(tList);
      setAssignments(aList);
      setClasses(cList);
      setSubjects(sList);

      if (cList.length > 0 && !assignClassId) setAssignClassId(cList[0].id);
      if (sList.length > 0 && !assignSubjectId) setAssignSubjectId(sList[0].id);
      if (tList.length > 0 && !assignTeacherId) setAssignTeacherId(tList[0].id);
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, [assignClassId, assignSubjectId, assignTeacherId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openAddTeacher = () => {
    setEditingTeacher(null);
    setFullName('');
    setTeacherCode('');
    setPhone('');
    setEmail('');
    setSpecialtySubject(subjects[0]?.name || '');
    setQualification('');
    setIsTeacherModalOpen(true);
  };

  const openEditTeacher = (t: TeacherItem) => {
    setEditingTeacher(t);
    setFullName(t.fullName);
    setTeacherCode(t.teacherCode);
    setPhone(t.phone);
    setEmail(t.email || '');
    setSpecialtySubject(t.specialtySubject || '');
    setQualification(t.qualification || '');
    setIsTeacherModalOpen(true);
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !teacherCode.trim() || !phone.trim()) return;
    setSubmitting(true);
    setBanner(null);

    try {
      const payload = {
        teacherCode: teacherCode.trim().toUpperCase(),
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        specialtySubject: specialtySubject.trim() || undefined,
        qualification: qualification.trim() || undefined,
      };

      if (editingTeacher) {
        await apiJson(`/teachers/${editingTeacher.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: `Đã cập nhật hồ sơ giáo viên ${fullName.trim()}!` });
      } else {
        await apiJson('/teachers', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setBanner({
          type: 'ok',
          text: `Đã tạo tài khoản & hồ sơ giáo viên ${fullName.trim()} (Mật khẩu mặc định: Password@123)!`,
        });
      }
      setIsTeacherModalOpen(false);
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (t: TeacherItem) => {
    if (!window.confirm(`Xác nhận xóa hồ sơ giáo viên ${t.fullName} (${t.teacherCode})?`)) return;
    setBanner(null);
    try {
      const res = await apiJson<{ message?: string }>(`/teachers/${t.id}`, {
        method: 'DELETE',
      });
      setBanner({ type: 'ok', text: res?.message || 'Đã xóa giáo viên thành công' });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignClassId || !assignSubjectId || !assignTeacherId) return;
    setBanner(null);
    try {
      await apiJson('/assignments', {
        method: 'POST',
        body: JSON.stringify({
          classId: assignClassId,
          subjectId: assignSubjectId,
          teacherId: assignTeacherId,
        }),
      });
      setBanner({ type: 'ok', text: 'Đã gán phân công giảng dạy vào cơ sở dữ liệu!' });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    setBanner(null);
    try {
      await apiJson(`/assignments/${id}`, { method: 'DELETE' });
      setBanner({ type: 'ok', text: 'Đã xóa phân công giảng dạy!' });
      await loadData();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const filteredTeachers = teachers.filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      t.fullName.toLowerCase().includes(q) ||
      t.teacherCode.toLowerCase().includes(q) ||
      (t.specialtySubject?.toLowerCase().includes(q) ?? false) ||
      t.phone.includes(q)
    );
  });

  const subjectNames = Array.from(new Set(subjects.map((s) => s.name)));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Giáo Viên &amp; Ma Trận Phân Công
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Quản lý đội ngũ giáo viên bộ môn, chủ nhiệm và phân công giảng dạy trực tiếp từ PostgreSQL.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddTeacher}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-sm transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm giáo viên mới</span>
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

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tổng số giáo viên
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {teachers.length} giáo viên
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Đang làm GVCN
            </div>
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
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Lượt phân công dạy
            </div>
            <div className="text-2xl font-bold text-indigo-600 mt-0.5">
              {assignments.length} phân công
            </div>
          </div>
        </div>
      </div>

      {/* Switch Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Danh sách Giáo viên ({teachers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              activeTab === 'matrix'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100'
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
              placeholder="Tìm theo tên, mã GV, SĐT, bộ môn..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white py-16 rounded-2xl border border-slate-200/80 flex items-center justify-center gap-2 text-slate-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Đang tải dữ liệu giáo viên &amp; phân công từ PostgreSQL...</span>
        </div>
      ) : activeTab === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-6">Giáo Viên</th>
                  <th className="py-3.5 px-6">Mã GV</th>
                  <th className="py-3.5 px-6">Bộ Môn &amp; Trình Độ</th>
                  <th className="py-3.5 px-6">Liên Hệ</th>
                  <th className="py-3.5 px-6">Chủ Nhiệm</th>
                  <th className="py-3.5 px-6 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTeachers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                      Chưa có hồ sơ giáo viên nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  filteredTeachers.map((t) => (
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
                          {t.specialtySubject || 'Chưa cập nhật'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {t.qualification || '—'}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="text-xs text-slate-700 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {t.phone}
                        </div>
                        {t.email && (
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {t.email}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        {t.homeroomClass ? (
                          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                            GVCN Lớp {t.homeroomClass.name}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Giáo viên bộ môn</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditTeacher(t)}
                            title="Sửa giáo viên"
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTeacher(t)}
                            title="Xóa giáo viên"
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
      ) : (
        /* Tab 2: Assignment Matrix */
        <div className="space-y-4">
          <form
            onSubmit={handleAddAssignment}
            className="bg-white p-5 rounded-2xl border border-slate-200/80 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chọn Lớp học
              </label>
              <select
                value={assignClassId}
                onChange={(e) => setAssignClassId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp {c.name} (Khối {c.gradeLevel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Chọn Môn học
              </label>
              <select
                value={assignSubjectId}
                onChange={(e) => setAssignSubjectId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Giáo viên phụ trách
              </label>
              <select
                value={assignTeacherId}
                onChange={(e) => setAssignTeacherId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.specialtySubject || t.teacherCode})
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
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-400 text-sm">
                      Chưa có phân công giảng dạy nào trong CSDL.
                    </td>
                  </tr>
                ) : (
                  assignments.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3.5 px-6">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-xs">
                          {a.class.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-slate-800">
                        {a.subject.name}{' '}
                        <span className="text-xs font-mono text-slate-400">({a.subject.code})</span>
                      </td>
                      <td className="py-3.5 px-6 text-slate-700">
                        <span className="font-semibold">{a.teacher.fullName}</span>{' '}
                        <span className="text-xs text-slate-400">({a.teacher.teacherCode})</span>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(a.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Teacher */}
      {isTeacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-base">
                {editingTeacher ? 'Chỉnh Sửa Hồ Sơ Giáo Viên' : 'Thêm Hồ Sơ Giáo Viên'}
              </h3>
              <button
                type="button"
                onClick={() => setIsTeacherModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg leading-none"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveTeacher} className="p-6 space-y-4">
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại *
                  </label>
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên *
                </label>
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
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chuyên môn
                  </label>
                  <input
                    list="subject-suggestions"
                    placeholder="VD: Toán học"
                    value={specialtySubject}
                    onChange={(e) => setSpecialtySubject(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                  />
                  <datalist id="subject-suggestions">
                    {subjectNames.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trình độ
                  </label>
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
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingTeacher ? 'Lưu Thay Đổi' : 'Lưu Giáo Viên'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
