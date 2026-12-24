'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  ShieldCheck,
  Webhook,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface AdminInvoice {
  id: string;
  invoiceCode: string;
  title: string;
  studentName: string;
  studentCode: string;
  className: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: string;
  payments: Array<{
    id: string;
    amount: number;
    provider: string;
    externalTxId: string;
    paidAt: string;
  }>;
}

interface TuitionListResponse {
  summary: {
    totalInvoices: number;
    paidCount: number;
    unpaidCount: number;
    totalExpected: number;
    totalCollected: number;
    totalRemaining: number;
  };
  invoices: AdminInvoice[];
}

export default function AdminTuitionPage() {
  const [data, setData] = useState<TuitionListResponse | null>(null);
  const [classes, setClasses] = useState<Array<{ id: string; name: string }>>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showBankConfig, setShowBankConfig] = useState(false);
  const [bankBin, setBankBin] = useState('970436');
  const [bankName, setBankName] = useState('Vietcombank');
  const [bankAccountNo, setBankAccountNo] = useState('0011001932418');
  const [bankAccountName, setBankAccountName] = useState('TRUONG TIEU HOC KIM DONG');
  const [title, setTitle] = useState('Học phí & Bán trú tháng 01/2027');
  const [classId, setClassId] = useState('');
  const [dueDate, setDueDate] = useState('2027-01-15');
  const [itemName, setItemName] = useState('Học phí chính khóa');
  const [itemAmount, setItemAmount] = useState('1500000');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [invRes, clsRes, bankRes] = await Promise.all([
        apiJson<TuitionListResponse>('/tuition/invoices'),
        apiJson<Array<{ id: string; name: string }>>('/classes').catch(() => []),
        apiJson<{ bin: string; bankName: string; accountNo: string; accountName: string }>(
          '/tuition/bank-config',
        ).catch(() => null),
      ]);
      setData(invRes);
      if (bankRes) {
        setBankBin(bankRes.bin);
        setBankName(bankRes.bankName);
        setBankAccountNo(bankRes.accountNo);
        setBankAccountName(bankRes.accountName);
      }
      const clsList = Array.isArray(clsRes) ? clsRes : [];
      setClasses(clsList);
      if (clsList[0]?.id) setClassId((p) => p || clsList[0].id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveBankConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      await apiJson('/tuition/bank-config', {
        method: 'PUT',
        body: JSON.stringify({
          bin: bankBin,
          bankName,
          accountNo: bankAccountNo,
          accountName: bankAccountName,
        }),
      });
      setMsg('Đã lưu cấu hình Tài khoản ngân hàng nhận VietQR của trường!');
      setShowBankConfig(false);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleBulkCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMsg(null);
    try {
      const res = await apiJson<{ createdCount: number }>('/tuition/invoices/bulk', {
        method: 'POST',
        body: JSON.stringify({
          title,
          classId,
          dueDate,
          items: [{ name: itemName, amount: Number(itemAmount) }],
        }),
      });
      setMsg(`Đã tạo thành công ${res.createdCount} hóa đơn học phí.`);
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleManualVerify = async (inv: AdminInvoice) => {
    setBusyId(inv.id);
    setError(null);
    setMsg(null);
    try {
      await apiJson(`/tuition/invoices/${inv.id}/verify-payment`, {
        method: 'PATCH',
        body: JSON.stringify({
          amount: inv.remainingAmount,
          method: 'BANK_TRANSFER_MANUAL',
          note: 'Kế toán nhà trường đã đối chiếu sao kê ngân hàng',
        }),
      });
      setMsg(`Kế toán đã xác nhận đối soát hóa đơn ${inv.invoiceCode}.`);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSimulateWebhook = async (inv: AdminInvoice) => {
    setBusyId(`wh-${inv.id}`);
    setError(null);
    setMsg(null);
    try {
      const apiBase =
        process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4100/api/v1';
      const resp = await fetch(`${apiBase}/tuition/webhook/sepay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Apikey classo_sepay_dev_secret_2026',
        },
        body: JSON.stringify({
          id: `SEPAY-${Date.now()}`,
          referenceCode: `FT${Date.now()}`,
          content: `CHUYEN KHOAN HOC PHI ${inv.invoiceCode}`,
          transferAmount: inv.remainingAmount,
          transferType: 'in',
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json?.message || 'Webhook failed');
      setMsg(`Webhook SePay đã tự động đối soát & gạch nợ hóa đơn ${inv.invoiceCode}!`);
      await loadData();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-emerald-600" />
            Quản lý Học phí & Đối soát Ngân hàng
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Chỉ đổi trạng thái Đã thanh toán qua Webhook SePay/payOS/Casso hoặc Kế toán duyệt.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowBankConfig((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-sm font-semibold"
          >
            <CreditCard className="w-4 h-4 text-slate-500" />
            Tài khoản VietQR
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Tạo đợt thu theo lớp
          </button>
        </div>
      </div>

      {showBankConfig && (
        <form
          onSubmit={handleSaveBankConfig}
          className="bg-white rounded-2xl border border-blue-200 p-5 space-y-3 shadow-sm"
        >
          <h2 className="font-bold text-slate-900 text-sm">
            Cấu hình Tài khoản ngân hàng nhận học phí VietQR
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Tên ngân hàng (VD: Vietcombank)"
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
            <input
              type="text"
              required
              value={bankBin}
              onChange={(e) => setBankBin(e.target.value)}
              placeholder="Mã BIN (VD: 970436)"
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
            <input
              type="text"
              required
              value={bankAccountNo}
              onChange={(e) => setBankAccountNo(e.target.value)}
              placeholder="Số tài khoản"
              className="rounded-xl border border-slate-300 px-3 py-2 font-mono"
            />
            <input
              type="text"
              required
              value={bankAccountName}
              onChange={(e) => setBankAccountName(e.target.value)}
              placeholder="Tên chủ tài khoản (không dấu)"
              className="rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowBankConfig(false)}
              className="px-4 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              Lưu tài khoản VietQR
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleBulkCreate}
          className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
        >
          <h2 className="font-bold text-slate-900">Phát hành hóa đơn học phí theo lớp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              required
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Tên khoản thu"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              min={1000}
              value={itemAmount}
              onChange={(e) => setItemAmount(e.target.value)}
              placeholder="Số tiền (VND)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              Phát hành hóa đơn
            </button>
          </div>
        </form>
      )}

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Tổng phải thu</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {data.summary.totalExpected.toLocaleString('vi-VN')}đ
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Đã đối soát</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {data.summary.totalCollected.toLocaleString('vi-VN')}đ
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Còn lại chưa thu</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">
              {data.summary.totalRemaining.toLocaleString('vi-VN')}đ
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-600" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Mã HĐ</th>
                <th className="px-4 py-3">Học sinh</th>
                <th className="px-4 py-3">Khoản thu</th>
                <th className="px-4 py-3 text-right">Số tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Đối soát</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.invoices ?? []).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-700">
                    {inv.invoiceCode}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{inv.studentName}</div>
                    <div className="text-xs text-slate-500">
                      {inv.studentCode} · {inv.className}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{inv.title}</div>
                    <div className="text-xs text-slate-500">Hạn: {inv.dueDate}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {inv.totalAmount.toLocaleString('vi-VN')}đ
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-bold ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {inv.status === 'PAID' ? 'Đã đối soát' : 'Chờ đối soát'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {inv.status !== 'PAID' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleSimulateWebhook(inv)}
                          className="inline-flex items-center whitespace-nowrap gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold"
                          title="Giả lập ngân hàng gọi Webhook SePay"
                        >
                          <Webhook className="w-3.5 h-3.5 shrink-0" />
                          Webhook SePay
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleManualVerify(inv)}
                          className="inline-flex items-center whitespace-nowrap gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          Kế toán duyệt
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {inv.payments[0]?.provider || 'PAID'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
