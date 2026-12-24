'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileSignature,
  Loader2,
  XCircle,
} from 'lucide-react';
import {
  apiJson,
  fetchCurrentProfile,
  getStoredToken,
  switchSeededRoleSession,
} from '@/lib/api';

interface ParentConsentItem {
  formId: string;
  studentId: string;
  studentName: string;
  className: string;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  deadline: string;
  isExpired: boolean;
  status: string;
  creatorName: string;
  response: {
    id: string;
    decision: 'APPROVED' | 'DECLINED';
    note: string | null;
    respondedBy: string;
    respondedAt: string;
  } | null;
}

export default function ParentConsentsPage() {
  const router = useRouter();
  const [items, setItems] = useState<ParentConsentItem[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<'PENDING' | 'HISTORY'>('PENDING');
  const [loading, setLoading] = useState(true);
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadConsents = useCallback(async () => {
    if (!getStoredToken()) {
      router.replace('/login?next=/parent/consents');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const me = await fetchCurrentProfile();
      if (me.currentRole !== 'PARENT') {
        await switchSeededRoleSession('PARENT');
      }
      const data = await apiJson<ParentConsentItem[]>('/consents/my-children');
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadConsents();
  }, [loadConsents]);

  const handleRespond = async (
    item: ParentConsentItem,
    decision: 'APPROVED' | 'DECLINED',
  ) => {
    const key = `${item.formId}-${item.studentId}`;
    setSubmittingKey(key);
    setError(null);
    setSuccessMsg(null);
    try {
      await apiJson(`/consents/${item.formId}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          studentId: item.studentId,
          decision,
          note: notes[key] || undefined,
        }),
      });
      setSuccessMsg(
        `Đã ghi nhận "${decision === 'APPROVED' ? 'Đồng ý' : 'Không đồng ý'}" cho phiếu "${item.title}".`,
      );
      await loadConsents();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmittingKey(null);
    }
  };

  const pendingItems = items.filter((i) => !i.response && i.status === 'OPEN');
  const historyItems = items.filter((i) => Boolean(i.response) || i.status !== 'OPEN');
  const displayList = tab === 'PENDING' ? pendingItems : historyItems;

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <div className="bg-slate-900 text-white pt-6 pb-8 px-4 sm:px-8">
        <div className="max-w-3xl mx-auto space-y-3">
          <Link
            href="/parent"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay lại Hôm nay của con
          </Link>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileSignature className="w-6 h-6 text-violet-400" />
            Phiếu đồng ý điện tử
          </h1>
          <p className="text-xs text-slate-300">
            Xác nhận tham gia dã ngoại, khám sức khỏe, ngoại khóa hoặc chụp ảnh — có lưu lịch sử xác nhận minh bạch.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-8 -mt-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-2 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('PENDING')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'PENDING' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Chờ phản hồi ({pendingItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('HISTORY')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'HISTORY' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Lịch sử xác nhận ({historyItems.length})
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin text-violet-600 mx-auto mb-2" />
            Đang tải danh sách phiếu đồng ý...
          </div>
        ) : displayList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {tab === 'PENDING'
              ? 'Hiện không có phiếu đồng ý nào đang chờ bạn phản hồi.'
              : 'Chưa có lịch sử xác nhận phiếu đồng ý nào.'}
          </div>
        ) : (
          <div className="space-y-4">
            {displayList.map((item) => {
              const key = `${item.formId}-${item.studentId}`;
              const isBusy = submittingKey === key;
              return (
                <div
                  key={key}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[11px] font-bold">
                        {item.categoryLabel}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        HS: {item.studentName} ({item.className})
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        item.isExpired ? 'text-rose-600' : 'text-amber-700'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      Hạn: {new Date(item.deadline).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-line">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Người phát hành: {item.creatorName}
                    </p>
                  </div>

                  {item.response ? (
                    <div
                      className={`rounded-xl border p-3.5 text-xs ${
                        item.response.decision === 'APPROVED'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      <div className="font-bold flex items-center gap-1.5">
                        {item.response.decision === 'APPROVED' ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        {item.response.decision === 'APPROVED'
                          ? 'Gia đình đã ĐỒNG Ý'
                          : 'Gia đình KHÔNG ĐỒNG Ý'}
                      </div>
                      <div className="mt-1">
                        Xác nhận bởi {item.response.respondedBy} lúc{' '}
                        {new Date(item.response.respondedAt).toLocaleString('vi-VN')}
                      </div>
                      {item.response.note && (
                        <div className="mt-1 italic">Ghi chú: {item.response.note}</div>
                      )}
                    </div>
                  ) : item.isExpired || item.status !== 'OPEN' ? (
                    <div className="rounded-xl bg-slate-100 border border-slate-200 p-3 text-xs text-slate-600">
                      Phiếu đã hết hạn hoặc đã đóng. Vui lòng liên hệ GVCN nếu cần bổ sung.
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <input
                        type="text"
                        value={notes[key] || ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder="Ghi chú thêm cho GVCN (tùy chọn, VD: lưu ý dị ứng, say xe...)"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRespond(item, 'APPROVED')}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition inline-flex items-center justify-center gap-1.5"
                        >
                          {isBusy ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4" />
                          )}
                          Tôi Đồng ý cho con tham gia
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRespond(item, 'DECLINED')}
                          className="py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition inline-flex items-center justify-center gap-1.5"
                        >
                          <XCircle className="w-4 h-4" />
                          Không đồng ý
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
