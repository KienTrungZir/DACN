'use client';

import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Send,
  X,
  Loader2,
  ShieldCheck,
  BookOpen,
  Wrench,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { apiJson } from '@/lib/api';

interface Citation {
  index: number;
  title: string;
  sectionTitle?: string | null;
  sourceType: string;
  score: number;
  excerpt: string;
}

interface ToolBadge {
  toolName: string;
  label: string;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: Citation[];
  toolsUsed?: ToolBadge[];
  piiMaskedCount?: number;
  latencyMs?: number;
  model?: string;
}

interface DigestData {
  unreadNotifications: number;
  pendingHomeworkCount: number;
  upcomingExamCount: number;
  attendanceSummary: string;
}

const ROLE_PROMPTS: Record<'PARENT' | 'STUDENT' | 'TEACHER' | 'SCHOOL_ADMIN', string[]> = {
  PARENT: [
    'Tháng này 2 con Minh Khang và Ngọc Hân học tập và điểm danh thế nào?',
    'Hôm nay mình bỏ lỡ thông báo, bài tập hay lịch kiểm tra nào?',
    'Tiền ăn bán trú bao nhiêu và báo cắt cơm trước mấy giờ?',
    'Thực đơn bán trú tuần này và quy định dặn uống thuốc ra sao?',
  ],
  STUDENT: [
    'Kết quả học tập của con hiện tại thế nào và môn nào cần ôn thêm?',
    'Con còn phiếu bài tập và lịch kiểm tra định kỳ nào sắp tới?',
    'Trường Tiểu học Kim Đồng có những Câu lạc bộ năng khiếu nào?',
    'Tiêu chuẩn đạt Học sinh Xuất sắc theo Thông tư 27 là gì?',
  ],
  TEACHER: [
    'Hiện có bao nhiêu đơn xin nghỉ của phụ huynh đang chờ duyệt?',
    'Lịch dạy của tôi trong tuần này thế nào?',
    'Quy định đánh giá học sinh tiểu học theo Thông tư 27 và khóa sổ điểm?',
  ],
  SCHOOL_ADMIN: [
    'Thống kê chuyên cần và sĩ số toàn trường Tiểu học Kim Đồng hôm nay?',
    'Tỷ lệ học sinh Hoàn thành tốt toàn trường hiện tại ra sao?',
    'Gần đây có ai chỉnh sửa điểm hoặc thao tác nhạy cảm trong Audit Log không?',
  ],
};

function unwrap<T>(raw: any): T {
  return (raw && typeof raw === 'object' && 'data' in raw && !('answer' in raw) && !('unreadNotifications' in raw)
    ? raw.data
    : raw) as T;
}

export function ClassoAiAssistant({
  role,
  inlineCard = false,
}: {
  role: 'PARENT' | 'STUDENT' | 'TEACHER' | 'SCHOOL_ADMIN';
  inlineCard?: boolean;
}) {
  const [open, setOpen] = useState(inlineCard);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [digest, setDigest] = useState<DigestData | null>(null);
  const [expandedCiteId, setExpandedCiteId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        role === 'PARENT'
          ? 'Xin chào Quý Phụ huynh! Mình là Trợ lý AI Classo. Bạn có thể hỏi về điểm số, chuyên cần, bài tập, lịch thi của con hoặc quy chế, bán trú, lịch họp của trường.'
          : role === 'STUDENT'
            ? 'Chào bạn! Mình là Trợ lý Học tập AI Classo. Bạn có thể hỏi về điểm số, thời khóa biểu, bài tập về nhà, lịch thi, quy chế phòng thi hoặc CLB của trường.'
            : 'Xin chào! Mình là Trợ lý AI Classo có hỗ trợ truy xuất quy chế (pgvector) và số liệu thời gian thực theo đúng phân quyền của bạn.',
    },
  ]);

  useEffect(() => {
    if (role === 'PARENT' || role === 'STUDENT') {
      apiJson<any>('/rag/digest')
        .then((raw) => setDigest(unwrap<DigestData>(raw)))
        .catch(() => {});
    }
  }, [role]);

  const askQuestion = async (qText?: string) => {
    const q = (qText ?? input).trim();
    if (!q || sending) return;
    setOpen(true);
    setInput('');
    setSending(true);

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: q,
    };
    setTurns((prev) => [...prev, userTurn]);

    try {
      const raw = await apiJson<any>('/rag/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q, topK: 6 }),
      });
      const res = unwrap<{
        answer: string;
        citations?: Citation[];
        toolsUsed?: ToolBadge[];
        piiMaskedCount?: number;
        latencyMs?: number;
        model?: string;
      }>(raw);

      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res?.answer || 'Xin lỗi, mình chưa nhận được phản hồi hợp lệ.',
          citations: res?.citations ?? [],
          toolsUsed: res?.toolsUsed ?? [],
          piiMaskedCount: res?.piiMaskedCount ?? 0,
          latencyMs: res?.latencyMs,
          model: res?.model,
        },
      ]);
    } catch (err) {
      setTurns((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: `Không thể kết nối Trợ lý AI: ${(err as Error).message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const suggestions = ROLE_PROMPTS[role];

  const chatPanel = (
    <div
      className={
        inlineCard
          ? 'bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden'
          : 'fixed bottom-20 right-5 z-50 w-[380px] max-w-[calc(100vw-24px)] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[600px]'
      }
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-300" />
          <div>
            <div className="font-bold text-sm">
              {role === 'PARENT'
                ? 'Trợ lý AI Phụ huynh (Hybrid RAG)'
                : role === 'STUDENT'
                  ? 'Trợ lý AI Học tập (Hybrid RAG)'
                  : 'Trợ lý AI Classo'}
            </div>
            <div className="text-[11px] text-blue-100 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              Bảo mật Nghị định 13 · Lọc quyền trước khi truy xuất
            </div>
          </div>
        </div>
        {!inlineCard && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 rounded-lg hover:bg-white/15"
            aria-label="Đóng Trợ lý AI"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Tóm tắt "Hôm nay bạn bỏ lỡ gì?" cho Phụ huynh / Học sinh */}
      {digest && (role === 'PARENT' || role === 'STUDENT') && (
        <div className="bg-indigo-50/70 border-b border-indigo-100 px-4 py-2.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-indigo-800">Hôm nay:</span>
          <span className="px-2 py-0.5 rounded-full bg-white text-slate-700 border border-indigo-100">
            🔔 {digest.unreadNotifications} TB chưa đọc
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white text-slate-700 border border-indigo-100">
            📝 {digest.pendingHomeworkCount} BTVN chưa xong
          </span>
          <span className="px-2 py-0.5 rounded-full bg-white text-slate-700 border border-indigo-100">
            📅 {digest.upcomingExamCount} lịch thi
          </span>
        </div>
      )}

      {/* Câu hỏi gợi ý nhanh */}
      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 flex flex-wrap gap-1.5">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            disabled={sending}
            onClick={() => askQuestion(s)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-700 text-slate-700 font-medium transition text-left disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Danh sách hội thoại */}
      <div className="p-3.5 space-y-3 overflow-y-auto max-h-[340px] bg-white">
        {turns.map((turn) => (
          <div
            key={turn.id}
            className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed max-w-[92%] whitespace-pre-line ${
                turn.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              {turn.text}
            </div>

            {/* Tool Badges & Citations */}
            {turn.role === 'assistant' && (turn.toolsUsed?.length || turn.citations?.length) ? (
              <div className="mt-1.5 max-w-[95%] space-y-1.5">
                {turn.toolsUsed && turn.toolsUsed.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {turn.toolsUsed.map((tb) => (
                      <span
                        key={tb.toolName}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                      >
                        <Wrench className="w-2.5 h-2.5" />
                        {tb.label}
                      </span>
                    ))}
                  </div>
                )}

                {turn.citations && turn.citations.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCiteId((prev) => (prev === turn.id ? null : turn.id))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      <BookOpen className="w-3 h-3" />
                      Xem {turn.citations.length} nguồn trích dẫn
                      {expandedCiteId === turn.id ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                    {expandedCiteId === turn.id && (
                      <div className="mt-1.5 space-y-1.5">
                        {turn.citations.slice(0, 4).map((c) => (
                          <div
                            key={c.index}
                            className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px]"
                          >
                            <div className="font-bold text-slate-800">
                              [{c.index}] {c.title}
                              {c.sectionTitle ? ` — ${c.sectionTitle}` : ''}
                            </div>
                            <div className="text-slate-600 mt-0.5 line-clamp-2">{c.excerpt}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-blue-600">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Đang tra cứu dữ liệu trường & bảng điểm...
          </div>
        )}
      </div>

      {/* Ô nhập câu hỏi */}
      <div className="p-3 border-t border-slate-100 bg-white flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && askQuestion()}
          placeholder="Nhập câu hỏi của bạn..."
          className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="button"
          onClick={() => askQuestion()}
          disabled={sending || !input.trim()}
          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          Gửi
        </button>
      </div>
    </div>
  );

  if (inlineCard) {
    return chatPanel;
  }

  return (
    <>
      {open && chatPanel}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition"
      >
        <Sparkles className="w-4 h-4 text-amber-300" />
        <span>Trợ lý AI Classo</span>
      </button>
    </>
  );
}
