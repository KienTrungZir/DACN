'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Sparkles,
  UploadCloud,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { apiFetchWithAuth } from '@/lib/api';

interface PreviewRow {
  rowNumber: number;
  data: {
    studentCode: string;
    fullName: string;
    dateOfBirth: string;
    gender: string;
    className: string;
    classId: string | null;
    address: string;
    parentFullName: string;
    parentPhone: string;
    parentRelationship: string;
  };
  status: 'VALID' | 'ERROR';
  errors: string[];
}

interface PreviewSummary {
  totalRows: number;
  validCount: number;
  errorCount: number;
  rows: PreviewRow[];
}

const DEMO_PREVIEW: PreviewSummary = {
  totalRows: 5,
  validCount: 3,
  errorCount: 2,
  rows: [
    {
      rowNumber: 2,
      data: {
        studentCode: 'HS2026-101',
        fullName: 'Nguyễn Minh Khôi',
        dateOfBirth: '2011-05-15',
        gender: 'Nam',
        className: '10A1',
        classId: null,
        address: 'Ba Đình, Hà Nội',
        parentFullName: 'Nguyễn Văn Hùng',
        parentPhone: '0912345601',
        parentRelationship: 'Bố',
      },
      status: 'VALID',
      errors: [],
    },
    {
      rowNumber: 3,
      data: {
        studentCode: 'HS2026-102',
        fullName: 'Phạm Thảo Vy',
        dateOfBirth: '2011-08-20',
        gender: 'Nữ',
        className: '10A2',
        classId: null,
        address: 'Tây Hồ, Hà Nội',
        parentFullName: 'Lê Thị Hoa',
        parentPhone: '0912345602',
        parentRelationship: 'Mẹ',
      },
      status: 'VALID',
      errors: [],
    },
    {
      rowNumber: 4,
      data: {
        studentCode: 'HS2026-001',
        fullName: 'Trần Gia Hưng',
        dateOfBirth: '31/02/2011',
        gender: 'Nam',
        className: '10A9',
        classId: null,
        address: 'Cầu Giấy, Hà Nội',
        parentFullName: 'Trần Văn K',
        parentPhone: '09123',
        parentRelationship: 'Bố',
      },
      status: 'ERROR',
      errors: [
        'Ngày sinh phải đúng định dạng YYYY-MM-DD hoặc DD/MM/YYYY',
        'SĐT phụ huynh phải bắt đầu bằng 0 và gồm 9-11 chữ số',
        'Mã học sinh HS2026-001 đã tồn tại trong trường',
        'Lớp "10A9" chưa tồn tại trong niên khóa hiện tại',
      ],
    },
    {
      rowNumber: 5,
      data: {
        studentCode: 'HS2026-103',
        fullName: 'Vũ Bảo Ngọc',
        dateOfBirth: '2011-11-04',
        gender: 'Nữ',
        className: '10A1',
        classId: null,
        address: 'Đống Đa, Hà Nội',
        parentFullName: 'Vũ Mạnh Dũng',
        parentPhone: '0912345603',
        parentRelationship: 'Bố',
      },
      status: 'VALID',
      errors: [],
    },
    {
      rowNumber: 6,
      data: {
        studentCode: 'HS2026-101',
        fullName: 'Đỗ Tuấn Kiệt',
        dateOfBirth: '2011-09-12',
        gender: 'Nam',
        className: '10A3',
        classId: null,
        address: 'Hoàn Kiếm, Hà Nội',
        parentFullName: 'Đỗ Minh Hải',
        parentPhone: '0912345604',
        parentRelationship: 'Bố',
      },
      status: 'ERROR',
      errors: ['Mã học sinh HS2026-101 bị trùng với dòng 2 trong file'],
    },
  ],
};

export default function ImportStudentsPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [preview, setPreview] = useState<PreviewSummary | null>(null);
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'VALID' | 'ERROR'>('ALL');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [jobProgress, setJobProgress] = useState<number | null>(null);

  const handleDownloadTemplate = async () => {
    setStatusBanner(null);
    try {
      const res = await apiFetchWithAuth('/students/import/template');
      if (!res.ok) throw new Error('API chưa sẵn sàng');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mau_danh_sach_hoc_sinh_classo.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Fallback tạo file CSV UTF-8 BOM nếu Backend chưa bật
      const bom = '\uFEFF';
      const csv =
        bom +
        'STT,Mã học sinh (*),Họ và tên (*),Ngày sinh (*),Giới tính (*),Tên lớp,Địa chỉ,Họ tên phụ huynh,SĐT phụ huynh,Quan hệ\n' +
        '1,HS2026-101,Nguyễn Minh Khôi,15/05/2011,Nam,10A1,"Ba Đình, Hà Nội",Nguyễn Văn Hùng,0912345601,Bố\n' +
        '2,HS2026-102,Phạm Thảo Vy,20/08/2011,Nữ,10A2,"Tây Hồ, Hà Nội",Lê Thị Hoa,0912345602,Mẹ\n';
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mau_danh_sach_hoc_sinh_classo.csv';
      a.click();
      URL.revokeObjectURL(url);
      setStatusBanner({
        type: 'warning',
        text: 'Backend chưa kết nối nên đã tải tạm file mẫu CSV. Khi bật Backend + Docker, hệ thống sẽ tải file .xlsx định dạng chuẩn Bộ GD&ĐT.',
      });
    }
  };

  const uploadForPreview = async (file: File) => {
    setSelectedFileName(file.name);
    setStatusBanner(null);
    setJobProgress(null);
    setIsLoadingPreview(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetchWithAuth('/students/import/preview', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message || 'Lỗi đọc file Excel');
      }
      setPreview(json.data);
      setFilterStatus('ALL');
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: `${(err as Error).message}. Bạn có thể bấm "Nạp dữ liệu mẫu kiểm thử" để xem trước luồng kiểm tra lỗi.`,
      });
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadForPreview(file);
    }
  };

  const pollJobStatus = async (jobId: string) => {
    for (let attempt = 0; attempt < 40; attempt++) {
      await new Promise((r) => setTimeout(r, 750));
      const res = await apiFetchWithAuth(`/students/import/jobs/${jobId}`);
      if (!res.ok) break;
      const json = await res.json();
      const job = json.data;
      setJobProgress(typeof job.progress === 'number' ? job.progress : 50);

      if (job.state === 'completed') {
        setJobProgress(100);
        setStatusBanner({
          type: 'success',
          text: `BullMQ hoàn tất: Đã nhập ${job.result?.imported ?? 0} học sinh, bỏ qua ${job.result?.skipped ?? 0} dòng trùng.`,
        });
        return;
      }
      if (job.state === 'failed') {
        throw new Error(job.failedReason || 'Tác vụ xử lý nền BullMQ thất bại');
      }
    }
  };

  const handleCommitImport = async () => {
    if (!preview) return;
    const validRows = preview.rows.filter((r) => r.status === 'VALID').map((r) => r.data);
    if (validRows.length === 0) return;

    setIsCommitting(true);
    setStatusBanner(null);
    try {
      const res = await apiFetchWithAuth('/students/import/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: validRows, skipDuplicates: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message || 'Import thất bại');
      }

      if (json.data?.queued && json.data?.jobId) {
        setJobProgress(10);
        await pollJobStatus(json.data.jobId);
      } else {
        setStatusBanner({
          type: 'success',
          text: json.message || `Đã nhập thành công ${json.data?.imported ?? validRows.length} học sinh vào CSDL!`,
        });
      }
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: (err as Error).message,
      });
    } finally {
      setIsCommitting(false);
    }
  };

  const displayedRows =
    preview?.rows.filter((r) => (filterStatus === 'ALL' ? true : r.status === filterStatus)) ?? [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/students"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Hồ sơ Học sinh</span>
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Import Hàng Loạt Học Sinh từ Excel
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hỗ trợ file chuẩn Bộ GD&ĐT (.xlsx), tự động kiểm tra trùng mã HS, đối chiếu lớp học và xử lý nền qua Redis BullMQ.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedFileName('du_lieu_mau_demo.xlsx');
              setPreview(DEMO_PREVIEW);
              setFilterStatus('ALL');
              setStatusBanner({
                type: 'warning',
                text: 'Đang hiển thị dữ liệu mô phỏng (3 dòng hợp lệ, 2 dòng lỗi) để bạn kiểm tra UI đối chiếu lỗi.',
              });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Nạp dữ liệu mẫu kiểm thử</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Tải File Mẫu (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Banner notification */}
      {statusBanner && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center gap-3 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : statusBanner.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {statusBanner.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          ) : statusBanner.type === 'warning' ? (
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          ) : (
            <XCircle className="w-5 h-5 shrink-0 text-rose-600" />
          )}
          <span className="font-medium">{statusBanner.text}</span>
        </div>
      )}

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`bg-white border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition ${
          isDragging
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void uploadForPreview(file);
          }}
        />
        <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
          {isLoadingPreview ? (
            <Loader2 className="w-7 h-7 animate-spin" />
          ) : (
            <UploadCloud className="w-7 h-7" />
          )}
        </div>
        <div className="text-sm font-bold text-slate-900">
          {selectedFileName ? (
            <span className="inline-flex items-center gap-2 text-blue-700">
              <FileSpreadsheet className="w-4 h-4" />
              {selectedFileName}
            </span>
          ) : (
            'Kéo thả file Excel (.xlsx) vào đây hoặc bấm để chọn tệp'
          )}
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Hệ thống sẽ phân tích & tô đỏ các dòng sai định dạng trước khi lưu chính thức vào PostgreSQL.
        </p>
      </div>

      {/* Preview Table */}
      {preview && (
        <div className="space-y-4">
          {/* Summary Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterStatus('ALL')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterStatus === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Tất cả ({preview.totalRows})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('VALID')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterStatus === 'VALID'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                Hợp lệ ({preview.validCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterStatus('ERROR')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterStatus === 'ERROR' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-700'
                }`}
              >
                Lỗi cần sửa ({preview.errorCount})
              </button>
            </div>

            <button
              type="button"
              disabled={preview.validCount === 0 || isCommitting}
              onClick={handleCommitImport}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-semibold shadow-sm transition"
            >
              {isCommitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Xác nhận Import {preview.validCount} học sinh hợp lệ</span>
            </button>
          </div>

          {jobProgress !== null && (
            <div className="bg-white p-4 rounded-2xl border border-blue-200">
              <div className="flex justify-between text-xs font-semibold text-blue-700 mb-1.5">
                <span>Tiến trình xử lý nền (Redis BullMQ)</span>
                <span>{jobProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-blue-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${jobProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Data Rows */}
          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Dòng</th>
                    <th className="py-3 px-4">Mã HS</th>
                    <th className="py-3 px-4">Họ & Tên</th>
                    <th className="py-3 px-4">Ngày sinh</th>
                    <th className="py-3 px-4">Lớp</th>
                    <th className="py-3 px-4">Phụ huynh</th>
                    <th className="py-3 px-4">Trạng thái Kiểm tra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedRows.map((row) => {
                    const isErr = row.status === 'ERROR';
                    return (
                      <tr
                        key={`${row.rowNumber}-${row.data.studentCode}`}
                        className={isErr ? 'bg-rose-50/60' : 'hover:bg-slate-50/60'}
                      >
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-500">
                          #{row.rowNumber}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800">
                          {row.data.studentCode || '—'}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">
                          {row.data.fullName || '—'}
                          <div className="text-[11px] text-slate-400 font-normal">{row.data.gender}</div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">{row.data.dateOfBirth}</td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold">
                            {row.data.className || 'Chưa xếp'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700">
                          <div>{row.data.parentFullName || '—'}</div>
                          <div className="text-[11px] text-slate-400">{row.data.parentPhone}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          {isErr ? (
                            <div className="space-y-1">
                              {row.errors.map((errMsg, idx) => (
                                <div
                                  key={idx}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[11px] font-medium mr-1"
                                >
                                  <XCircle className="w-3 h-3 shrink-0" />
                                  <span>{errMsg}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Hợp lệ
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
