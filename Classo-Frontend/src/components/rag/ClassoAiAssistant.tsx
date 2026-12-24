'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { apiJson } from '@/lib/api';
import { RagAnswerRenderer } from './RagAnswerRenderer';

interface Citation {
  index: number;
  title: string;
  sectionTitle?: string | null;
  sourceType: string;
  audience?: string;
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
  grounded?: boolean;
  toolsUsed?: ToolBadge[];
  citations?: Citation[];
  latencyMs?: number;
  model?: string;
  provider?: string;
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
    'Lớp 5A1 tôi chủ nhiệm có sĩ số bao nhiêu và có đơn nghỉ nào chờ duyệt?',
    'Gợi ý mẫu nhận xét Toán & Tiếng Việt mức Hoàn thành tốt Thông tư 27?',
    'Quy trình điểm danh 08:00 và dặn uống thuốc 3 đúng cho học sinh?',
  ],
  SCHOOL_ADMIN: [
    'Thống kê chuyên cần, sĩ số và danh sách 6 lớp toàn trường hôm nay?',
    'Tỷ lệ học sinh Hoàn thành tốt toàn trường hiện tại ra sao?',
    'Quy trình kiểm thực 3 bước bếp ăn bán trú và kiểm toán Audit Log?',
  ],
};

const AUDIENCE_LABELS: Record<string, { label: string; cls: string }> = {
  LIVE_TOOL: { label: 'Dữ liệu thực tế', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  ROLE_ADMIN: { label: 'Nội bộ BGH', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  ROLE_TEACHER: { label: 'Nghiệp vụ GV', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
  ROLE_PARENT: { label: 'Phụ huynh', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  ROLE_STUDENT: { label: 'Học sinh', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  CLASS: { label: 'Lớp học', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  GRADE: { label: 'Khối lớp', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  STUDENT: { label: 'Cá nhân HS', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  ALL_SCHOOL: { label: 'Toàn trường', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

function unwrap<T>(raw: any): T {
  return (raw && typeof raw === 'object' && 'data' in raw && !('answer' in raw) && !('unreadNotifications' in raw)
    ? raw.data
    : raw) as T;
}

function createWelcomeTurn(role: 'PARENT' | 'STUDENT' | 'TEACHER' | 'SCHOOL_ADMIN'): ChatTurn {
  const welcomeText =
    role === 'PARENT'
      ? 'Xin chào Quý Phụ huynh! Em là **Trợ lý AI Trường Tiểu học Kim Đồng**.\n- Bố mẹ có thể hỏi nhanh về **điểm số, nhận xét, chuyên cần của từng con**.\n- Hoặc tra cứu **thực đơn bán trú, báo cắt cơm trước 08:00, dặn uống thuốc & lịch họp**.'
      : role === 'STUDENT'
        ? 'Chào con! **Cô/Thầy Trợ lý Classo** luôn sẵn sàng đồng hành cùng con.\n- Con có thể hỏi về **kết quả học tập, phiếu bài tập, lịch kiểm tra định kỳ**.\n- Hoặc tìm hiểu **Thư viện Xanh & 4 Câu lạc bộ năng khiếu** của trường nhé!'
        : role === 'TEACHER'
          ? 'Xin chào Thầy/Cô! Mình là **Trợ lý Nghiệp vụ Giáo viên Classo**.\n- Hỗ trợ kiểm tra **sĩ số lớp chủ nhiệm, đơn xin nghỉ chờ duyệt, lịch dạy**.\n- Gợi ý nhanh **mẫu nhận xét chuẩn Thông tư 27** và quy trình điểm danh/uống thuốc.'
          : 'Xin chào Ban Giám Hiệu! Trợ lý Điều hành Classo hỗ trợ **KPI sĩ số, học lực toàn trường, phân công 6 lớp, Audit Log** và quy trình quản trị nội bộ.';

  return { id: 'welcome', role: 'assistant', text: welcomeText };
}

export function ClassoAiAssistant({
  role,
  inlineCard = false,
}: {
  role: 'PARENT' | 'STUDENT' | 'TEACHER' | 'SCHOOL_ADMIN';
  inlineCard?: boolean;
}) {
  const [open, setOpen] = useState(inlineCard);
  const [wide, setWide] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [digest, setDigest] = useState<DigestData | null>(null);
  const [expandedCiteId, setExpandedCiteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>(() => [createWelcomeTurn(role)]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    if (role === 'PARENT' || role === 'STUDENT') {
      apiJson<any>('/rag/digest')
        .then((raw) => {
          if (active) setDigest(unwrap<DigestData>(raw));
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [role]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [turns, sending]);

  const handleCopy = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    }
  };

  const askQuestion = async (override?: string) => {
    const q = (override ?? input).trim();
    if (!q || sending) return;
    setInput('');
    setTurns((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: q }]);
    setSending(true);
    try {
      const raw = await apiJson<any>('/rag/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q, topK: 6 }),
      });
      const res = unwrap<any>(raw);
      setTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res?.answer || 'Chưa có câu trả lời.',
          grounded: res?.grounded,
          toolsUsed: res?.toolsUsed ?? [],
          citations: res?.citations ?? [],
          latencyMs: res?.latencyMs,
          model: res?.model,
          provider: res?.provider,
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

  const headerTitle =
    role === 'PARENT'
      ? 'Trợ lý AI Phụ huynh'
      : role === 'STUDENT'
        ? 'Trợ lý AI Học tập'
        : role === 'TEACHER'
          ? 'Trợ lý AI Giáo viên'
          : 'Trợ lý AI Ban Giám Hiệu';

  const chatPanel = (
    <div
      className={
        inlineCard
          ? 'bg-white rounded-2xl border border-indigo-200/90 shadow-sm overflow-hidden flex flex-col'
          : `fixed bottom-20 right-5 z-50 ${
              wide ? 'w-[580px]' : 'w-[440px]'
            } max-w-[calc(100vw-24px)] bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[680px] transition-all duration-200`
      }
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 px-4 py-3 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-sm truncate">{headerTitle}</div>
            <div className="text-[11px] text-blue-100 flex items-center gap-1 truncate">
              <ShieldCheck className="w-3 h-3 shrink-0 text-emerald-300" />
              <span>Trường Tiểu học Kim Đồng · Bảo mật NĐ 13/2023</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setTurns([createWelcomeTurn(role)])}
            className="p-1.5 rounded-lg hover:bg-white/15 transition"
            title="Bắt đầu cuộc trò chuyện mới"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {!inlineCard && (
            <>
              <button
                type="button"
                onClick={() => setWide((v) => !v)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition hidden sm:inline-flex"
                title={wide ? 'Thu gọn khung chat' : 'Mở rộng khung chat'}
              >
                {wide ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition"
                aria-label="Đóng Trợ lý AI"
              >
                <X className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tóm tắt "Hôm nay" cho Phụ huynh / Học sinh */}
      {digest && (role === 'PARENT' || role === 'STUDENT') && (
        <div className="bg-indigo-50/70 border-b border-indigo-100 px-4 py-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-indigo-800">Hôm nay:</span>
          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-indigo-100 font-medium">
            🔔 {digest.unreadNotifications} TB chưa đọc
          </span>
          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-indigo-100 font-medium">
            📝 {digest.pendingHomeworkCount} BTVN chưa xong
          </span>
          <span className="inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full bg-white text-slate-700 border border-indigo-100 font-medium">
            📅 {digest.upcomingExamCount} lịch KTĐK
          </span>
        </div>
      )}

      {/* Câu hỏi gợi ý nhanh */}
      <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-100 flex flex-wrap gap-1.5">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            disabled={sending}
            onClick={() => askQuestion(s)}
            className="text-[11.5px] px-3 py-1 rounded-full bg-white border border-slate-200/90 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-700 text-slate-700 font-medium transition text-left disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Danh sách hội thoại */}
      <div
        ref={scrollRef}
        className={`p-4 space-y-4 overflow-y-auto bg-slate-50/60 ${
          inlineCard ? 'max-h-[460px]' : 'flex-1 min-h-[260px] max-h-[430px]'
        }`}
      >
        {turns.map((turn) =>
          turn.role === 'user' ? (
            <div key={turn.id} className="flex justify-end">
              <div className="rounded-2xl rounded-tr-sm px-4 py-2.5 text-[13.5px] leading-relaxed max-w-[85%] bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs">
                {turn.text}
              </div>
            </div>
          ) : (
            <div key={turn.id} className="flex items-start gap-2.5">
              {/* Avatar AI */}
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                {/* Thẻ trả lời trắng rõ ràng, thoáng mắt */}
                <div className="bg-white rounded-2xl rounded-tl-sm border border-slate-200/90 shadow-xs px-4 py-3.5">
                  {/* Dải Tool Badges phía trên nếu có dữ liệu thực tế PostgreSQL */}
                  {turn.toolsUsed && turn.toolsUsed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2.5 pb-2.5 border-b border-slate-100">
                      {turn.toolsUsed.map((tb) => (
                        <span
                          key={tb.toolName}
                          className="whitespace-nowrap inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                        >
                          <Wrench className="w-2.5 h-2.5" />
                          {tb.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Nội dung Markdown + Citation Badges đẹp */}
                  <RagAnswerRenderer
                    text={turn.text}
                    onCitationClick={() => setExpandedCiteId(turn.id)}
                  />

                  {/* Footer của thẻ trả lời: nguồn trích dẫn + sao chép + model/độ trễ */}
                  {turn.id !== 'welcome' && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <div className="flex items-center gap-2">
                        {turn.citations && turn.citations.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCiteId((prev) => (prev === turn.id ? null : turn.id))
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition"
                          >
                            <BookOpen className="w-3 h-3" />
                            <span>{turn.citations.length} nguồn trích dẫn</span>
                            {expandedCiteId === turn.id ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        )}
                        {turn.latencyMs !== undefined && (
                          <span className="hidden sm:inline text-slate-400">
                            {turn.provider === 'gemini' ? 'Gemini AI' : 'Trích xuất chuẩn'} ·{' '}
                            {(turn.latencyMs / 1000).toFixed(1)}s
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(turn.id, turn.text)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 font-medium transition"
                      >
                        {copiedId === turn.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-600">Đã chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Sao chép</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Ngăn nguồn trích dẫn có phân loại rõ ràng */}
                {expandedCiteId === turn.id && turn.citations && turn.citations.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 pl-1">
                    {turn.citations.slice(0, 5).map((c) => {
                      const badge =
                        AUDIENCE_LABELS[c.sourceType === 'LIVE_TOOL' ? 'LIVE_TOOL' : c.audience || 'ALL_SCHOOL'] ??
                        AUDIENCE_LABELS.ALL_SCHOOL;
                      return (
                        <div
                          key={c.index}
                          className="rounded-xl border border-slate-200/90 bg-white p-2.5 text-xs shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-semibold text-slate-800 leading-snug">
                              <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-blue-100 text-blue-700 text-[10px] font-bold mr-1.5">
                                {c.index}
                              </span>
                              {c.title}
                              {c.sectionTitle ? (
                                <span className="font-normal text-slate-500"> — {c.sectionTitle}</span>
                              ) : null}
                            </div>
                            <span
                              className={`inline-flex items-center whitespace-nowrap shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-slate-600 mt-1 text-[11.5px] leading-relaxed line-clamp-2">
                            {c.excerpt}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ),
        )}

        {/* Skeleton Typing Indicator */}
        {sending && (
          <div className="flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
            </div>
            <div className="bg-white rounded-2xl rounded-tl-sm border border-slate-200 px-4 py-3 shadow-xs space-y-2 w-64">
              <div className="text-xs font-medium text-blue-600 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" />
                Đang tra cứu dữ liệu & tổng hợp câu trả lời...
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full w-full animate-pulse" />
              <div className="h-2.5 bg-slate-100 rounded-full w-4/5 animate-pulse" />
            </div>
          </div>
        )}
      </div>

      {/* Ô nhập câu hỏi */}
      <div className="p-3 border-t border-slate-200/80 bg-white flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && askQuestion()}
          placeholder="Nhập câu hỏi của bạn (VD: điểm của con, bán trú, lịch kiểm tra)..."
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3.5 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition"
        />
        <button
          type="button"
          onClick={() => askQuestion()}
          disabled={sending || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50 transition"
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
        <span>{headerTitle}</span>
      </button>
    </>
  );
}
