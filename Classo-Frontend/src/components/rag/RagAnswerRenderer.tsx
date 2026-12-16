'use client';

import React from 'react';

interface RagAnswerRendererProps {
  text: string;
  onCitationClick?: (index: number) => void;
}

/**
 * Render nội dung trả lời từ Classo AI (Markdown nhẹ + trích dẫn [1], [2])
 * thành giao diện rõ ràng, phân cấp trực quan, dễ đọc trên cả Desktop và Mobile.
 */
export function RagAnswerRenderer({ text, onCitationClick }: RagAnswerRendererProps) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');

  const renderInline = (raw: string, keyPrefix: string): React.ReactNode[] => {
    // Tách theo: **bold**, `code`, [1] (trích dẫn), *italic*
    const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[\d+\]|\*[^*\n]+\*)/g;
    const parts = raw.split(tokenRegex);

    return parts.map((part, idx) => {
      const key = `${keyPrefix}-${idx}`;
      if (!part) return null;

      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={key} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }

      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={key}
            className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-100 text-indigo-700 font-mono text-[12px] border border-slate-200/80"
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      if (/^\[\d+\]$/.test(part)) {
        const citeNum = Number(part.slice(1, -1));
        return (
          <button
            key={key}
            type="button"
            onClick={() => onCitationClick?.(citeNum)}
            title={`Xem nguồn trích dẫn ${part}`}
            className="inline-flex items-center justify-center align-baseline mx-0.5 px-1.5 py-0.2 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 text-[10.5px] font-bold leading-4 transition cursor-pointer"
          >
            {citeNum}
          </button>
        );
      }

      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={key} className="italic text-slate-700">
            {part.slice(1, -1)}
          </em>
        );
      }

      return <React.Fragment key={key}>{part}</React.Fragment>;
    });
  };

  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Bỏ qua dòng trống liên tiếp
    if (!trimmed) {
      i += 1;
      continue;
    }

    // Đường kẻ ngang ---
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="my-2.5 border-slate-200/80" />);
      i += 1;
      continue;
    }

    // Tiêu đề Markdown (# / ## / ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      blocks.push(
        <div
          key={`h-${i}`}
          className={`flex items-center gap-2 ${
            level === 1
              ? 'text-[14.5px] font-bold text-slate-900 pt-1'
              : 'text-[13.5px] font-bold text-indigo-900 pt-1'
          }`}
        >
          <span className="w-1 h-4 rounded-full bg-indigo-500 shrink-0" />
          <span>{renderInline(content, `h-${i}`)}</span>
        </div>,
      );
      i += 1;
      continue;
    }

    // Dòng in đậm nguyên dòng dạng tiêu đề mục (VD: **Bé Trần Minh Khang (Lớp 5A1):**)
    if (
      /^\*\*[^*]+\*\*:?$/.test(trimmed) ||
      (/^(Học sinh|Bé|Lớp)\s+.+/.test(trimmed) && trimmed.includes('—'))
    ) {
      blocks.push(
        <div
          key={`sh-${i}`}
          className="mt-2 first:mt-0 px-3 py-1.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-[13px] font-semibold text-indigo-950"
        >
          {renderInline(trimmed, `sh-${i}`)}
        </div>,
      );
      i += 1;
      continue;
    }

    // Danh sách gạch đầu dòng (- / * / • / ->)
    if (/^(\s*)(?:[-*•]|->)\s+/.test(line)) {
      const listItems: Array<{ indent: boolean; text: string; lineIdx: number }> = [];
      while (i < lines.length && /^(\s*)(?:[-*•]|->)\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)(?:[-*•]|->)\s+(.+)$/);
        if (m) {
          listItems.push({
            indent: m[1].length >= 2,
            text: m[2].trim(),
            lineIdx: i,
          });
        }
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${listItems[0]?.lineIdx ?? i}`} className="space-y-1.5 my-1">
          {listItems.map((item) => (
            <li
              key={`li-${item.lineIdx}`}
              className={`flex items-start gap-2 text-[13px] leading-relaxed text-slate-700 ${
                item.indent ? 'pl-4' : ''
              }`}
            >
              <span
                className={`mt-2 rounded-full shrink-0 ${
                  item.indent ? 'w-1.5 h-1.5 bg-slate-400' : 'w-1.5 h-1.5 bg-blue-500'
                }`}
              />
              <span className="flex-1 min-w-0">{renderInline(item.text, `li-${item.lineIdx}`)}</span>
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Danh sách đánh số (1. / 2. / 3.)
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const numItems: Array<{ num: string; text: string; lineIdx: number }> = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*(\d+)[.)]\s+(.+)$/);
        if (m) {
          numItems.push({ num: m[1], text: m[2].trim(), lineIdx: i });
        }
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${numItems[0]?.lineIdx ?? i}`} className="space-y-1.5 my-1">
          {numItems.map((item) => (
            <li
              key={`oli-${item.lineIdx}`}
              className="flex items-start gap-2.5 text-[13px] leading-relaxed text-slate-700"
            >
              <span className="mt-0.5 w-5 h-5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold flex items-center justify-center shrink-0">
                {item.num}
              </span>
              <span className="flex-1 min-w-0">{renderInline(item.text, `oli-${item.lineIdx}`)}</span>
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Đoạn văn bản thường
    blocks.push(
      <p key={`p-${i}`} className="text-[13.5px] leading-6 text-slate-700">
        {renderInline(trimmed, `p-${i}`)}
      </p>,
    );
    i += 1;
  }

  return <div className="space-y-2">{blocks}</div>;
}
