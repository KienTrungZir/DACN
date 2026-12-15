'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Upload,
  Search,
  Send,
  Trash2,
  FileText,
  ShieldCheck,
  Database,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { apiFetchWithAuth, apiJson } from '@/lib/api';

interface RagDoc {
  id: string;
  title: string;
  sourceType: string;
  audience: string;
  fileName?: string | null;
  status: string;
  chunkCount: number;
  uploaderName?: string;
  createdAt: string;
}

interface Citation {
  index: number;
  documentId: string;
  title: string;
  sectionTitle?: string | null;
  sourceType: string;
  audience: string;
  score: number;
  excerpt: string;
}

interface AskResponse {
  answer: string;
  grounded: boolean;
  provider: string;
  model: string;
  piiMaskedCount: number;
  latencyMs: number;
  citations: Citation[];
}

interface SearchItem {
  id: string;
  title: string;
  sectionTitle?: string | null;
  sourceType: string;
  audience: string;
  vectorScore: number;
  ftsScore: number;
  hybridScore: number;
  excerpt: string;
}

const SAMPLE_QUESTIONS = [
  'Nghỉ không phép mấy buổi thì bị hạ hạnh kiểm?',
  'Cách tính điểm trung bình môn theo Thông tư 22 như thế nào?',
  'Phụ huynh cần gửi đơn xin nghỉ học trước mấy giờ?',
  'Hạn nộp đề cương Hội thi Khoa học Kỹ thuật & STEM là khi nào?',
  'Giá vé máy bay đi Phú Quốc hôm nay bao nhiêu?',
];

export default function AdminRagPage() {
  const [activeTab, setActiveTab] = useState<'docs' | 'ask' | 'search'>('docs');
  const [docs, setDocs] = useState<RagDoc[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [reindexing, setReindexing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form thêm tài liệu
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState('ALL_SCHOOL');
  const [submittingDoc, setSubmittingDoc] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Hỏi đáp AI
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askResult, setAskResult] = useState<AskResponse | null>(null);

  // Tìm kiếm ngữ nghĩa
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchItems, setSearchItems] = useState<SearchItem[]>([]);

  const loadDocuments = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const res = await apiJson<{
        data?: { totalDocuments: number; totalChunks: number; documents: RagDoc[] };
      }>('/rag/documents');
      const payload = res.data;
      setDocs(payload?.documents ?? []);
      setTotalChunks(payload?.totalChunks ?? 0);
    } catch (err) {
      setFeedback(`Không tải được kho tri thức: ${(err as Error).message}`);
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleReindex = async () => {
    setReindexing(true);
    setFeedback(null);
    try {
      const res = await apiJson<{
        data?: { seededPolicyDocs: number; syncedLiveRecords: number; totalChunks: number };
      }>('/rag/reindex-school', { method: 'POST' });
      const d = res.data;
      setFeedback(
        `Đã đồng bộ thành công: ${d?.seededPolicyDocs ?? 0} quy chế mới, ${d?.syncedLiveRecords ?? 0} bản ghi Thông báo/Feed/Nhận xét, tổng ${d?.totalChunks ?? 0} vector chunks.`,
      );
      await loadDocuments();
    } catch (err) {
      setFeedback(`Lỗi đồng bộ: ${(err as Error).message}`);
    } finally {
      setReindexing(false);
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmittingDoc(true);
    setFeedback(null);
    try {
      await apiJson('/rag/documents', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          sourceType: 'POLICY_DOC',
          audience,
        }),
      });
      setTitle('');
      setContent('');
      setFeedback('Đã nạp tài liệu và sinh vector thành công!');
      await loadDocuments();
    } catch (err) {
      setFeedback(`Lỗi nạp tài liệu: ${(err as Error).message}`);
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());
      formData.append('audience', audience);
      const res = await apiFetchWithAuth('/rag/documents/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `HTTP ${res.status}`);
      }
      setTitle('');
      setFeedback(`Đã tải tệp "${file.name}" và tạo vector chunks thành công!`);
      await loadDocuments();
    } catch (err) {
      setFeedback(`Lỗi tải tệp: ${(err as Error).message}`);
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (id: string, docTitle: string) => {
    if (!confirm(`Xóa tài liệu "${docTitle}" và toàn bộ vector chunks liên quan?`)) return;
    try {
      await apiJson(`/rag/documents/${id}`, { method: 'DELETE' });
      setFeedback(`Đã xóa "${docTitle}".`);
      await loadDocuments();
    } catch (err) {
      setFeedback(`Lỗi xóa tài liệu: ${(err as Error).message}`);
    }
  };

  const handleAsk = async (qOverride?: string) => {
    const q = (qOverride ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setAsking(true);
    setAskResult(null);
    try {
      const res = await apiJson<{ data?: AskResponse }>('/rag/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q, topK: 6 }),
      });
      if (res.data) setAskResult(res.data);
    } catch (err) {
      setFeedback(`Lỗi hỏi đáp AI: ${(err as Error).message}`);
    } finally {
      setAsking(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await apiJson<{ data?: { items: SearchItem[] } }>(
        `/rag/search?q=${encodeURIComponent(searchQuery.trim())}&topK=8`,
      );
      setSearchItems(res.data?.items ?? []);
    } catch (err) {
      setFeedback(`Lỗi tìm kiếm ngữ nghĩa: ${(err as Error).message}`);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-600" />
            Kho Tri Thức AI (Classo RAG · pgvector)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý tài liệu quy chế, đồng bộ thông báo/bảng tin thành vector và kiểm thử Hỏi đáp có tiền lọc quyền theo trường.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReindex}
          disabled={reindexing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60"
        >
          {reindexing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Nạp 4 Quy chế mẫu & Đồng bộ DB
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-bold underline ml-4">
            Đóng
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Tài liệu đã nạp</div>
            <div className="text-xl font-bold text-slate-900">{docs.length}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Vector Chunks (pgvector 768d)</div>
            <div className="text-xl font-bold text-slate-900">{totalChunks}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500">Bảo mật Nghị định 13/2023</div>
            <div className="text-sm font-bold text-emerald-700">Pre-Filter SQL + PII Masking + Audit</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {[
          { key: 'docs', label: 'Kho tài liệu & Vector', icon: BookOpen },
          { key: 'ask', label: 'Kiểm thử Hỏi đáp AI', icon: Sparkles },
          { key: 'search', label: 'Tìm kiếm Ngữ nghĩa Hybrid', icon: Search },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as any)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'docs' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Form nạp tài liệu */}
          <form
            onSubmit={handleCreateDoc}
            className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit"
          >
            <h2 className="font-bold text-slate-900">Nạp Quy chế / Tài liệu mới</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tiêu đề tài liệu
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Quy định đồng phục & bán trú HK2"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phạm vi truy cập (Pre-Filter Audience)
              </label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="ALL_SCHOOL">Toàn trường (ALL_SCHOOL)</option>
                <option value="GRADE">Theo Khối (GRADE)</option>
                <option value="CLASS">Theo Lớp (CLASS)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nội dung văn bản (hỗ trợ tiêu đề Điều / Mục / Markdown)
              </label>
              <textarea
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Dán nội dung quy chế hoặc tải tệp .txt/.md bên dưới..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={submittingDoc || !title.trim() || !content.trim()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                {submittingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                Lưu & Tạo Vector
              </button>
              <label className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer">
                {uploadingFile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Tải file
                <input
                  type="file"
                  accept=".txt,.md,.csv,.pdf,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          </form>

          {/* Bảng danh sách tài liệu */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Danh sách tài liệu trong pgvector</h2>
              <span className="text-xs text-slate-500">{docs.length} tài liệu</span>
            </div>
            {loadingDocs ? (
              <div className="p-8 text-center text-slate-500 text-sm">Đang tải kho tri thức...</div>
            ) : docs.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                Chưa có tài liệu nào. Bấm <b>&ldquo;Nạp 4 Quy chế mẫu & Đồng bộ DB&rdquo;</b> để khởi tạo ngay!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                {docs.map((doc) => (
                  <div key={doc.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate">{doc.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 font-medium">
                          {doc.sourceType}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                          {doc.audience}
                        </span>
                        <span>{doc.chunkCount} chunks</span>
                        <span>· {doc.status}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDoc(doc.id, doc.title)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Xóa tài liệu"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'ask' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAsk(q)}
                className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-medium transition"
              >
                {q}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
              placeholder="Đặt câu hỏi về quy chế, nội quy, thông báo của trường..."
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => handleAsk()}
              disabled={asking || !question.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Hỏi AI
            </button>
          </div>

          {askResult && (
            <div className="space-y-4 pt-2">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs text-slate-500">
                  <span className="font-bold text-blue-700">
                    Classo AI ({askResult.model}) · {askResult.grounded ? 'Có căn cứ tài liệu' : 'Từ chối an toàn'}
                  </span>
                  <span>
                    PII đã che: {askResult.piiMaskedCount} · Độ trễ: {askResult.latencyMs}ms
                  </span>
                </div>
                <div className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">
                  {askResult.answer}
                </div>
              </div>

              {askResult.citations.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Nguồn trích dẫn ({askResult.citations.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {askResult.citations.map((c) => (
                      <div key={c.index} className="rounded-xl border border-slate-200 p-3 text-xs">
                        <div className="font-bold text-slate-900">
                          [{c.index}] {c.title}
                        </div>
                        {c.sectionTitle && (
                          <div className="text-blue-600 font-medium mt-0.5">{c.sectionTitle}</div>
                        )}
                        <div className="text-slate-600 mt-1 line-clamp-3">{c.excerpt}</div>
                        <div className="text-[11px] text-slate-400 mt-1.5">
                          {c.sourceType} · {c.audience} · Score: {c.score}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'search' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm ngữ nghĩa trên Nội quy, Thông báo, Bảng tin..."
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm"
            />
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
            >
              {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Tìm kiếm
            </button>
          </form>

          <div className="space-y-3">
            {searchItems.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm text-slate-900">
                    {item.title} {item.sectionTitle ? `— ${item.sectionTitle}` : ''}
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    Hybrid: {item.hybridScore} (Vec {item.vectorScore} / FTS {item.ftsScore})
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5">{item.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
