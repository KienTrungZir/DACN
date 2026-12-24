'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  Printer,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  switchSeededRoleSession,
} from '@/lib/api';
import { connectRealtimeSocket } from '@/lib/realtime';

interface ParentInvoice {
  id: string;
  invoiceCode: string;
  title: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  className: string;
  items: Array<{ name: string; amount: number }>;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: string;
  paidAt: string | null;
  vietQr: {
    bankBin: string;
    bankName: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
    amount: number;
    qrImageUrl: string;
  } | null;
  payments: Array<{
    id: string;
    amount: number;
    method: string;
    provider: string;
    externalTxId: string;
    note: string | null;
    paidAt: string;
  }>;
}

export default function ParentTuitionPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<ParentInvoice[]>([]);
  const [studentFilter, setStudentFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInvoices = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent/tuition');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const me = await fetchCurrentProfile();
      if (me.currentRole !== 'PARENT') {
        await switchSeededRoleSession('PARENT');
      }
      const data = await apiJson<ParentInvoice[]>('/tuition/my-children');
      const list = Array.isArray(data) ? data : [];
      setInvoices(list);
      // Auto-select first unpaid invoice, or first invoice overall
      setSelectedId((prev) => {
        if (prev && list.some((i) => i.id === prev)) return prev;
        const firstUnpaid = list.find((i) => i.status !== 'PAID' && i.status !== 'CANCELLED');
        return firstUnpaid?.id || list[0]?.id || '';
      });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  useEffect(() => {
    const socket = connectRealtimeSocket();
    if (!socket) return;
    socket.on('tuition:paid', () => {
      void loadInvoices();
    });
    return () => {
      socket.disconnect();
    };
  }, [loadInvoices]);

  const students = useMemo(() => {
    const map = new Map<string, { id: string; name: string; className: string }>();
    for (const inv of invoices) {
      if (!map.has(inv.studentId)) {
        map.set(inv.studentId, {
          id: inv.studentId,
          name: inv.studentName,
          className: inv.className,
        });
      }
    }
    return Array.from(map.values());
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    if (studentFilter === 'ALL') return invoices;
    return invoices.filter((i) => i.studentId === studentFilter);
  }, [invoices, studentFilter]);

  const unpaidInvoices = useMemo(
    () => filteredInvoices.filter((i) => i.status !== 'PAID' && i.status !== 'CANCELLED'),
    [filteredInvoices],
  );
  const paidInvoices = useMemo(
    () => filteredInvoices.filter((i) => i.status === 'PAID'),
    [filteredInvoices],
  );

  const selectedInvoice = useMemo(() => {
    const found = filteredInvoices.find((i) => i.id === selectedId);
    if (found) return found;
    return unpaidInvoices[0] ?? filteredInvoices[0] ?? null;
  }, [filteredInvoices, unpaidInvoices, selectedId]);

  const totalRemaining = useMemo(
    () => unpaidInvoices.reduce((s, i) => s + i.remainingAmount, 0),
    [unpaidInvoices],
  );
  const totalPaid = useMemo(
    () => filteredInvoices.reduce((s, i) => s + i.paidAmount, 0),
    [filteredInvoices],
  );

  const handleCopy = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      {/* Header */}
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto space-y-3">
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Hôm nay của con
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <CreditCard className="w-6 h-6 text-emerald-400" />
                Học phí &amp; Thanh toán VietQR
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                Chọn khoản cần đóng ở cột trái → quét mã VietQR trực tiếp ở cột phải. Hệ thống tự động gạch nợ khi ngân hàng đối soát.
              </p>
            </div>

            {students.length > 1 && (
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setStudentFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    studentFilter === 'ALL'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Tất cả con ({invoices.length})
                </button>
                {students.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStudentFilter(st.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      studentFilter === st.id
                        ? 'bg-emerald-500 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {st.name} ({st.className})
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 -mt-4 space-y-5">
        {/* Top Summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Tổng số tiền cần đóng</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">
              {totalRemaining.toLocaleString('vi-VN')}đ
            </div>
            <div className="text-[11px] text-slate-500">
              {unpaidInvoices.length} khoản đang chờ thanh toán
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Đã đối soát thanh toán</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {totalPaid.toLocaleString('vi-VN')}đ
            </div>
            <div className="text-[11px] text-slate-500">
              {paidInvoices.length} hóa đơn đã hoàn tất
            </div>
          </div>
          <div className="bg-blue-50 rounded-2xl border border-blue-200 p-4 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900 leading-relaxed">
              <strong>Đối soát tự động:</strong> Phụ huynh không cần tự bấm xác nhận. Giữ đúng mã{' '}
              <code className="font-mono font-bold">CLS...</code> khi quét QR để hệ thống tự gạch nợ qua Webhook ngân hàng.
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto mb-2" />
            Đang tải danh sách khoản thu...
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Hiện chưa có hóa đơn học phí nào.
          </div>
        ) : (
          /* SPLIT-VIEW: Left List (7 cols) + Right Sticky VietQR Panel (5 cols) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT COLUMN: Invoice List */}
            <div className="lg:col-span-7 space-y-5">
              {/* Group 1: Cần đóng */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
                    1. Các khoản cần đóng ({unpaidInvoices.length})
                  </h2>
                  <Link href="/parent/meals" className="text-xs font-semibold text-amber-700 hover:underline">
                    Xem tiền ăn cắt cơm →
                  </Link>
                </div>

                {unpaidInvoices.length === 0 ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Gia đình đã hoàn tất toàn bộ các khoản thu hiện tại!</span>
                  </div>
                ) : (
                  unpaidInvoices.map((inv) => {
                    const isSelected = selectedInvoice?.id === inv.id;
                    return (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => setSelectedId(inv.id)}
                        className={`w-full text-left bg-white rounded-2xl border p-4 transition shadow-xs ${
                          isSelected
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {inv.invoiceCode}
                              </span>
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                                {inv.status === 'PARTIAL' ? 'Đóng 1 phần' : 'Chưa thanh toán'}
                              </span>
                              <span className="text-xs font-semibold text-slate-600">
                                {inv.studentName} ({inv.className})
                              </span>
                            </div>
                            <div className="font-bold text-slate-900 text-sm mt-1.5">
                              {inv.title}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {inv.items.length} mục thu · Hạn nộp: <strong>{inv.dueDate}</strong>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-base font-extrabold text-rose-600">
                              {inv.remainingAmount.toLocaleString('vi-VN')}đ
                            </div>
                            <div className="text-[11px] font-semibold text-emerald-700 mt-1 inline-flex items-center gap-1">
                              <QrCode className="w-3.5 h-3.5" />
                              {isSelected ? 'Đang mở QR →' : 'Bấm để quét QR'}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Group 2: Đã đối soát */}
              {paidInvoices.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-sm font-extrabold text-slate-700 uppercase tracking-wide">
                    2. Đã đối soát thanh toán ({paidInvoices.length})
                  </h2>
                  {paidInvoices.map((inv) => {
                    const isSelected = selectedInvoice?.id === inv.id;
                    return (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => setSelectedId(inv.id)}
                        className={`w-full text-left bg-white rounded-2xl border p-4 transition ${
                          isSelected
                            ? 'border-blue-500 ring-2 ring-blue-500/20'
                            : 'border-slate-200 hover:border-slate-300 opacity-90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                {inv.invoiceCode}
                              </span>
                              <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                                ✓ Đã thanh toán
                              </span>
                              <span className="text-xs text-slate-600">
                                {inv.studentName} ({inv.className})
                              </span>
                            </div>
                            <div className="font-bold text-slate-800 text-sm mt-1">
                              {inv.title}
                            </div>
                            {inv.paidAt && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Đối soát lúc: {new Date(inv.paidAt).toLocaleString('vi-VN')}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-base font-bold text-emerald-700">
                              {inv.totalAmount.toLocaleString('vi-VN')}đ
                            </div>
                            <div className="text-[11px] text-blue-600 font-semibold mt-0.5">
                              Xem biên lai →
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Sticky VietQR & Breakdown Panel */}
            <div className="lg:col-span-5 lg:sticky lg:top-4">
              {selectedInvoice ? (
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        {selectedInvoice.invoiceCode}
                      </span>
                      <h3 className="font-bold text-slate-900 text-base mt-0.5">
                        {selectedInvoice.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        HS: {selectedInvoice.studentName} ({selectedInvoice.className}) · Hạn:{' '}
                        {selectedInvoice.dueDate}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-bold ${
                        selectedInvoice.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selectedInvoice.status === 'PAID' ? '✓ Đã đóng' : 'Chờ đối soát'}
                    </span>
                  </div>

                  {/* Line-item breakdown */}
                  <div className="rounded-xl bg-slate-50 border border-slate-200 divide-y divide-slate-200 text-xs">
                    {selectedInvoice.items.map((it, idx) => (
                      <div key={idx} className="px-3.5 py-2 flex items-center justify-between gap-2">
                        <span className="text-slate-700">{it.name}</span>
                        <span className="font-semibold text-slate-900 whitespace-nowrap">
                          {Number(it.amount).toLocaleString('vi-VN')}đ
                        </span>
                      </div>
                    ))}
                    <div className="px-3.5 py-2.5 flex items-center justify-between bg-slate-100/70 font-bold text-slate-900">
                      <span>Còn phải thanh toán</span>
                      <span className="text-sm text-rose-600">
                        {selectedInvoice.remainingAmount.toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                  </div>

                  {/* Direct VietQR Code (No modal!) */}
                  {selectedInvoice.vietQr ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col items-center space-y-3">
                      <div className="text-xs font-bold text-emerald-800 uppercase tracking-wide">
                        Quét mã VietQR bằng ứng dụng Ngân hàng
                      </div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedInvoice.vietQr.qrImageUrl}
                        alt={`VietQR ${selectedInvoice.invoiceCode}`}
                        className="w-56 h-56 object-contain rounded-xl bg-white p-2 border border-slate-200 shadow-xs"
                      />
                      <div className="w-full space-y-2 text-xs bg-white rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Ngân hàng:</span>
                          <strong className="text-slate-900">{selectedInvoice.vietQr.bankName}</strong>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Số tài khoản:</span>
                          <div className="flex items-center gap-1.5">
                            <strong className="font-mono text-slate-900">
                              {selectedInvoice.vietQr.accountNo}
                            </strong>
                            <button
                              type="button"
                              onClick={() => handleCopy('stk', selectedInvoice.vietQr!.accountNo)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedKey === 'stk' ? 'Đã chép' : 'Chép'}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Chủ tài khoản:</span>
                          <strong className="text-slate-900 text-right">
                            {selectedInvoice.vietQr.accountName}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                          <span className="text-slate-500">Nội dung CK:</span>
                          <div className="flex items-center gap-1.5">
                            <strong className="font-mono text-rose-700">
                              {selectedInvoice.vietQr.transferContent}
                            </strong>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy('memo', selectedInvoice.vietQr!.transferContent)
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 hover:bg-rose-200 text-[10px] font-bold text-rose-800"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedKey === 'memo' ? 'Đã chép' : 'Chép'}
                            </button>
                          </div>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 text-center">
                        Trạng thái tự động cập nhật trong 1–3 phút sau khi ngân hàng đối soát thành công.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          Biên lai điện tử đã đối soát
                        </span>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          In biên lai
                        </button>
                      </div>
                      {selectedInvoice.payments.map((p) => (
                        <div
                          key={p.id}
                          className="bg-white rounded-xl border border-emerald-200 p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-emerald-800">
                              +{p.amount.toLocaleString('vi-VN')}đ
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {new Date(p.paidAt).toLocaleString('vi-VN')}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Kênh: <strong>{p.provider}</strong> · Mã GD:{' '}
                            <code className="font-mono">{p.externalTxId}</code>
                          </div>
                          {p.note && <div className="text-[11px] text-slate-500">{p.note}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
