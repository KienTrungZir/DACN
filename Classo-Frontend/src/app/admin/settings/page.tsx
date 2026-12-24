'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Loader2,
  Plus,
  Save,
  Settings,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface SemesterItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

interface YearItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  semesters: SemesterItem[];
}

interface SchoolDetail {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  academicYears: YearItem[];
}

interface SubjectItem {
  id: string;
  name: string;
  code: string;
  gradeLevel: number;
}

export default function AdminSettingsPage() {
  const [school, setSchool] = useState<SchoolDetail | null>(null);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSchool, setSavingSchool] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // School form
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // New Academic Year form
  const [yearName, setYearName] = useState('');
  const [yearStart, setYearStart] = useState('2027-09-05');
  const [yearEnd, setYearEnd] = useState('2028-05-31');

  // New Subject form
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subGrade, setSubGrade] = useState(10);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sch, subs] = await Promise.all([
        apiJson<SchoolDetail>('/schools/current'),
        apiJson<SubjectItem[]>('/subjects'),
      ]);
      setSchool(sch);
      setSubjects(subs);
      setName(sch.name || '');
      setAddress(sch.address || '');
      setPhone(sch.phone || '');
      setEmail(sch.email || '');
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchool(true);
    setBanner(null);
    try {
      await apiJson('/schools/current', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
        }),
      });
      setBanner({ type: 'ok', text: 'Đã lưu thông tin trường học vào PostgreSQL & ghi Audit Log!' });
      window.dispatchEvent(new Event('classo:school-updated'));
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    } finally {
      setSavingSchool(false);
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yearName.trim()) return;
    setBanner(null);
    try {
      await apiJson('/academic-years', {
        method: 'POST',
        body: JSON.stringify({
          name: yearName.trim(),
          startDate: yearStart,
          endDate: yearEnd,
        }),
      });
      setYearName('');
      setBanner({ type: 'ok', text: `Đã tạo niên khóa ${yearName} kèm Học kỳ 1 & Học kỳ 2!` });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleSetCurrentYear = async (yearId: string) => {
    try {
      await apiJson(`/academic-years/${yearId}/set-current`, { method: 'PATCH' });
      window.dispatchEvent(new Event('classo:school-updated'));
      window.dispatchEvent(new Event('classo:semester-changed'));
      setBanner({ type: 'ok', text: 'Đã cập nhật niên khóa hiện tại của trường!' });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleSetCurrentSemester = async (semId: string) => {
    try {
      await apiJson(`/academic-years/semesters/${semId}/set-current`, { method: 'PATCH' });
      window.dispatchEvent(new Event('classo:school-updated'));
      window.dispatchEvent(new Event('classo:semester-changed'));
      setBanner({ type: 'ok', text: 'Đã cập nhật học kỳ làm việc hiện tại!' });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subCode.trim()) return;
    setBanner(null);
    try {
      await apiJson('/subjects', {
        method: 'POST',
        body: JSON.stringify({
          name: subName.trim(),
          code: subCode.trim().toUpperCase(),
          gradeLevel: Number(subGrade),
        }),
      });
      setSubName('');
      setSubCode('');
      setBanner({ type: 'ok', text: 'Đã thêm môn học mới vào danh mục trường!' });
      await loadAll();
    } catch (err) {
      setBanner({ type: 'err', text: (err as Error).message });
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span className="text-sm font-medium">Đang tải cấu hình hệ thống từ PostgreSQL...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-blue-600" />
          Cài đặt Trường học, Niên khóa &amp; Danh mục Môn học
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Quản trị thông tin định danh trường (`school_id`), chuyển đổi niên khóa/học kỳ hiện tại và danh mục môn học từ CSDL.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 1. School Profile Settings */}
        <form
          onSubmit={handleSaveSchool}
          className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-base">Hồ sơ Trường học (Tenant)</h3>
            <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-mono text-xs font-bold">
              {school?.code}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên trường *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Điện thoại</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSchool}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            {savingSchool ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Lưu cấu hình trường học</span>
          </button>
        </form>

        {/* 2. Academic Years & Semesters */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">Quản lý Niên khóa &amp; Học kỳ</h3>
          </div>

          <div className="space-y-3">
            {school?.academicYears?.map((yr) => (
              <div
                key={yr.id}
                className={`p-4 rounded-xl border ${
                  yr.isCurrent ? 'border-blue-300 bg-blue-50/40' : 'border-slate-200 bg-slate-50/40'
                } space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-slate-900">Niên khóa {yr.name}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      ({new Date(yr.startDate).toLocaleDateString('vi-VN')} –{' '}
                      {new Date(yr.endDate).toLocaleDateString('vi-VN')})
                    </span>
                  </div>
                  {yr.isCurrent ? (
                    <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold">
                      Đang hoạt động
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetCurrentYear(yr.id)}
                      className="px-3 py-1 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-xs font-semibold text-slate-700"
                    >
                      Đặt làm hiện tại
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {yr.semesters.map((sem) => (
                    <button
                      key={sem.id}
                      type="button"
                      onClick={() => handleSetCurrentSemester(sem.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        sem.isCurrent
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      {sem.name} {sem.isCurrent ? '✓ (Hiện tại)' : ''}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreateYear}
            className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tên niên khóa mới
              </label>
              <input
                placeholder="VD: 2027-2028"
                value={yearName}
                onChange={(e) => setYearName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Ngày khai giảng
              </label>
              <input
                type="date"
                value={yearStart}
                onChange={(e) => setYearStart(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Ngày bế giảng
              </label>
              <input
                type="date"
                value={yearEnd}
                onChange={(e) => setYearEnd(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
            </div>
            <button
              type="submit"
              className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm niên khóa
            </button>
          </form>
        </div>
      </div>

      {/* 3. Subjects Catalog */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">
              Danh mục Môn học Toàn trường ({subjects.length} môn)
            </h3>
          </div>
        </div>

        <form
          onSubmit={handleCreateSubject}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end bg-slate-50 p-4 rounded-xl border border-slate-200/70"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên môn học *</label>
            <input
              required
              placeholder="VD: Hóa học"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mã môn *</label>
            <input
              required
              placeholder="VD: HOA-10"
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Khối lớp</label>
            <select
              value={subGrade}
              onChange={(e) => setSubGrade(Number(e.target.value))}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white"
            >
              <option value={1}>Khối 1</option>
              <option value={2}>Khối 2</option>
              <option value={3}>Khối 3</option>
              <option value={4}>Khối 4</option>
              <option value={5}>Khối 5</option>
            </select>
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm môn học
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <div
              key={s.id}
              className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-2"
            >
              <span>{s.name}</span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-indigo-700">
                {s.code} · K{s.gradeLevel}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
