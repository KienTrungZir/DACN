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
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  apiFetchWithAuth,
  apiJson,
  getStoredUser,
  switchSeededRoleSession,
} from '@/lib/api';
import { RagAnswerRenderer } from '@/components/rag/RagAnswerRenderer';

interface RagDoc {
  id: string;
  title: string;
  sourceType: string;
  audience: string;
  gradeLevel?: number | null;
  classId?: string | null;
  fileName?: string | null;
  status: string;
  chunkCount: number;
  uploaderName?: string;
  createdAt: string;
}

interface SchoolClassOption {
  id: string;
  name: string;
  gradeLevel: number;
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
  'Tiền ăn bán trú bao nhiêu và báo cắt cơm trước mấy giờ?',
  'Tiêu chuẩn xét Học sinh Xuất sắc theo Thông tư 27 như thế nào?',
  'Quy định đưa đón học sinh tại cổng trường Tiểu học Kim Đồng ra sao?',
  'Lịch kiểm tra định kỳ cuối Học kỳ I môn Toán và Tiếng Việt khi nào?',
  'Giá vé máy bay đi Phú Quốc hôm nay bao nhiêu?',
];

function unwrapPayload<T>(raw: any): T {
  return (raw && typeof raw === 'object' && 'data' in raw && !('answer' in raw) && !('documents' in raw)
    ? raw.data
    : raw) as T;
}

export default function AdminRagPage() {
  const [activeTab, setActiveTab] = useState<'docs' | 'ask' | 'search'>('docs');
  const [docs, setDocs] = useState<RagDoc[]>([]);
  const [classes, setClasses] = useState<SchoolClassOption[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [reindexing, setReindexing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form thêm tài liệu
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<
    'ALL_SCHOOL' | 'ROLE_ADMIN' | 'ROLE_TEACHER' | 'ROLE_PARENT' | 'ROLE_STUDENT' | 'GRADE' | 'CLASS'
  >('ALL_SCHOOL');
  const [gradeLevel, setGradeLevel] = useState<number>(1);
  const [classId, setClassId] = useState<string>('');
  const [submittingDoc, setSubmittingDoc] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  // Hỏi đáp AI
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askResult, setAskResult] = useState<AskResponse | null>(null);

  // Tìm kiếm ngữ nghĩa
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchItems, setSearchItems] = useState<SearchItem[]>([]);

  const ensureAdminAndLoad = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const storedUser = getStoredUser();
      if (
        storedUser &&
        storedUser.currentRole !== 'SCHOOL_ADMIN' &&
        storedUser.currentRole !== 'SUPER_ADMIN'
      ) {
        await switchSeededRoleSession('SCHOOL_ADMIN');
      }

      const [rawDocs, rawClasses] = await Promise.all([
        apiJson<any>('/rag/documents'),
        apiJson<any>('/classes').catch(() => []),
      ]);

      const docPayload = unwrapPayload<{
        totalDocuments?: number;
        totalChunks?: number;
        documents?: RagDoc[];
      }>(rawDocs);

      const classList: SchoolClassOption[] = Array.isArray(rawClasses)
        ? rawClasses
        : Array.isArray(rawClasses?.items)
          ? rawClasses.items
          : [];

      setDocs(docPayload?.documents ?? []);
      setTotalChunks(docPayload?.totalChunks ?? 0);
      setClasses(classList);
      if (classList.length > 0) {
        setClassId((prev) => prev || classList[0].id);
      }
      setNotice((prev) => (prev?.type === 'error' ? null : prev));
    } catch (err) {
      setNotice({
        type: 'error',
        text: `Không tải được kho tri thức: ${(err as Error).message}`,
      });
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    void ensureAdminAndLoad();
    const onAuthChanged = () => void ensureAdminAndLoad();
    window.addEventListener('classo:auth-changed', onAuthChanged);
    return () => window.removeEventListener('classo:auth-changed', onAuthChanged);
  }, [ensureAdminAndLoad]);

  const handleReindex = async () => {
    setReindexing(true);
    setNotice(null);
    try {
      const raw = await apiJson<any>('/rag/reindex-school', { method: 'POST' });
      const d = unwrapPayload<{
        seededPolicyDocs?: number;
        syncedLiveRecords?: number;
        totalChunks?: number;
      }>(raw);
      setNotice({
        type: 'success',
        text: `Đồng bộ thành công: ${d?.seededPolicyDocs ?? 0} quy chế mới, ${d?.syncedLiveRecords ?? 0} bản ghi Thông báo/Feed/Nhận xét, tổng ${d?.totalChunks ?? 0} vector chunks trong pgvector.`,
      });
      await ensureAdminAndLoad();
    } catch (err) {
      setNotice({ type: 'error', text: `Lỗi đồng bộ: ${(err as Error).message}` });
    } finally {
      setReindexing(false);
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmittingDoc(true);
    setNotice(null);
    try {
      const body: Record<string, any> = {
        title: title.trim(),
        content: content.trim(),
        sourceType: 'POLICY_DOC',
        audience,
      };
      if (audience === 'GRADE') body.gradeLevel = Number(gradeLevel);
      if (audience === 'CLASS') body.classId = classId;

      const raw = await apiJson<any>('/rag/documents', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      const created = unwrapPayload<{ chunkCount?: number }>(raw);
      setTitle('');
      setContent('');
      setNotice({
        type: 'success',
        text: `Đã nạp tài liệu và sinh ${created?.chunkCount ?? ''} vector chunks thành công!`,
      });
      await ensureAdminAndLoad();
    } catch (err) {
      setNotice({ type: 'error', text: `Lỗi nạp tài liệu: ${(err as Error).message}` });
    } finally {
      setSubmittingDoc(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (title.trim()) formData.append('title', title.trim());
      formData.append('audience', audience);
      if (audience === 'GRADE') formData.append('gradeLevel', String(gradeLevel));
      if (audience === 'CLASS' && classId) formData.append('classId', classId);

      const res = await apiFetchWithAuth('/rag/documents/upload', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(json?.message)
          ? json.message.join(', ')
          : json?.message || `HTTP ${res.status}`;
        throw new Error(msg);
      }
      const created = unwrapPayload<{ chunkCount?: number }>(json);
      setTitle('');
      setNotice({
        type: 'success',
        text: `Đã tải tệp "${file.name}" và tạo ${created?.chunkCount ?? ''} vector chunks thành công!`,
      });
      await ensureAdminAndLoad();
    } catch (err) {
      setNotice({ type: 'error', text: `Lỗi tải tệp: ${(err as Error).message}` });
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const handleDeleteDoc = async (id: string, docTitle: string) => {
    if (!confirm(`Xóa tài liệu "${docTitle}" và toàn bộ vector chunks liên quan?`)) return;
    try {
      await apiJson(`/rag/documents/${id}`, { method: 'DELETE' });
      setNotice({ type: 'success', text: `Đã xóa "${docTitle}".` });
      await ensureAdminAndLoad();
    } catch (err) {
      setNotice({ type: 'error', text: `Lỗi xóa tài liệu: ${(err as Error).message}` });
    }
  };

  const handleAsk = async (qOverride?: string) => {
    const q = (qOverride ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setAsking(true);
    setNotice(null);
    setAskResult(null);
    try {
      const raw = await apiJson<any>('/rag/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q, topK: 6 }),
      });
      const result = unwrapPayload<AskResponse>(raw);
      if (result && typeof result.answer === 'string') {
        setAskResult(result);
      } else {
        throw new Error('Phản hồi từ máy chủ AI không đúng định dạng.');
      }
    } catch (err) {
      setNotice({ type: 'error', text: `Lỗi hỏi đáp AI: ${(err as Error).message}` });
    } finally {
      setAsking(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setHasSearched(true);
    setNotice(null);
    try {
      const raw = await apiJson<any>(
        `/rag/search?q=${encodeURIComponent(searchQuery.trim())}&topK=8`,
      );
      const payload = unwrapPayload<{ items?: SearchItem[] }>(raw);
      setSearchItems(payload?.items ?? []);
    } catch (err) {
      setNotice({ type: 'error', text: `Lỗi tìm kiếm ngữ nghĩa: ${(err as Error).message}` });
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Reindex Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-600" />
            Kho Tri Thức AI (Classo RAG · pgvector)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý tài liệu quy chế, đồng bộ thông báo/bảng tin thành vector 768 chiều và kiểm thử Hỏi đáp có tiền lọc quyền theo trường.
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

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            notice.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold underline shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {/* KPI Strip */}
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
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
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
                onChange={(e) => setAudience(e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="ALL_SCHOOL">Toàn trường (ALL_SCHOOL)</option>
                <option value="ROLE_ADMIN">Chỉ Ban Giám Hiệu (ROLE_ADMIN)</option>
                <option value="ROLE_TEACHER">Chỉ Giáo viên (ROLE_TEACHER)</option>
                <option value="ROLE_PARENT">Chỉ Phụ huynh (ROLE_PARENT)</option>
                <option value="ROLE_STUDENT">Chỉ Học sinh (ROLE_STUDENT)</option>
                <option value="GRADE">Theo Khối (GRADE)</option>
                <option value="CLASS">Theo Lớp (CLASS)</option>
              </select>
            </div>

            {audience === 'GRADE' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chọn Khối áp dụng
                </label>
                <select
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  <option value={1}>Khối 1</option>
                  <option value={2}>Khối 2</option>
                  <option value={3}>Khối 3</option>
                  <option value={4}>Khối 4</option>
                  <option value={5}>Khối 5</option>
                </select>
              </div>
            )}

            {audience === 'CLASS' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Chọn Lớp áp dụng
                </label>
                <select
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      Lớp {c.name} (Khối {c.gradeLevel})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nội dung văn bản (hỗ trợ tiêu đề Điều / Mục / Markdown)
              </label>
              <textarea
                rows={7}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Dán nội dung quy chế hoặc tải tệp .docx/.txt/.md bên dưới..."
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
                Tải file (.docx/.txt/.md)
                <input
                  type="file"
                  accept=".txt,.md,.csv,.docx,.pdf"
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
              <div className="p-8 text-center text-slate-500 text-sm flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang tải kho tri thức...
              </div>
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
                        <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-slate-100 font-medium">
                          {doc.sourceType}
                        </span>
                        <span className="inline-flex items-center whitespace-nowrap px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-medium">
                          {doc.audience}
                          {doc.gradeLevel ? ` (K${doc.gradeLevel})` : ''}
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
          <div className="text-xs font-semibold text-slate-500">
            Câu hỏi mẫu (bấm để hỏi thử ngay):
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={asking}
                onClick={() => handleAsk(q)}
                className="text-xs px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-medium transition disabled:opacity-50"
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

          {asking && (
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 text-sm text-blue-700 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Đang tiền lọc phân quyền (Pre-Filter), truy xuất pgvector và tổng hợp câu trả lời từ Gemini...
            </div>
          )}

          {askResult && (
            <div className="space-y-4 pt-2">
              <div className="rounded-2xl border border-blue-200/80 bg-white shadow-xs p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-bold text-blue-700">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Classo AI ({askResult.model}) · {askResult.grounded ? 'Có căn cứ tài liệu' : 'Từ chối an toàn'}
                  </span>
                  <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                    PII đã che: {askResult.piiMaskedCount} · Độ trễ: {(askResult.latencyMs / 1000).toFixed(1)}s
                  </span>
                </div>
                <RagAnswerRenderer text={askResult.answer} />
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
                          {c.sourceType} · {c.audience} · Hybrid Score: {c.score}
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
              placeholder="Tìm kiếm ngữ nghĩa trên Nội quy, Thông báo, Bảng tin (VD: đồng phục, STEM, học lực giỏi)..."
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

          {hasSearched && !searching && searchItems.length === 0 && (
            <div className="p-6 text-center text-sm text-slate-500 rounded-xl border border-dashed border-slate-200">
              Không tìm thấy đoạn tài liệu nào khớp với từ khóa tìm kiếm.
            </div>
          )}

          <div className="space-y-3">
            {searchItems.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-sm text-slate-900">
                    {item.title} {item.sectionTitle ? `— ${item.sectionTitle}` : ''}
                  </div>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    Hybrid: {item.hybridScore} (Vec {item.vectorScore} / FTS {item.ftsScore})
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 whitespace-pre-line">{item.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
