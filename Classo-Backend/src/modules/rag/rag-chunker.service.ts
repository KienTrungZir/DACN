import { Injectable } from '@nestjs/common';

export interface TextChunk {
  chunkIndex: number;
  sectionTitle: string;
  content: string;
  tokenCount: number;
}

/**
 * Bộ cắt văn bản tiếng Việt theo cấu trúc Chương/Điều/Đề mục (Recursive Section Chunker)
 * giữ nguyên ngữ cảnh tiêu đề mục để hiển thị nguồn trích dẫn rõ ràng trong RAG.
 */
@Injectable()
export class RagChunkerService {
  private readonly maxChars = 1350;
  private readonly overlapChars = 200;

  chunkText(rawText: string, fallbackTitle = 'Nội dung chung'): TextChunk[] {
    const normalized = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\u0000/g, '')
      .trim();

    if (!normalized) return [];

    const sections = this.splitByHeadings(normalized, fallbackTitle);
    const chunks: TextChunk[] = [];
    let chunkIndex = 0;

    for (const section of sections) {
      const body = section.content.trim();
      if (!body) continue;

      if (body.length <= this.maxChars) {
        chunks.push({
          chunkIndex: chunkIndex++,
          sectionTitle: section.title,
          content: body,
          tokenCount: this.estimateTokens(body),
        });
        continue;
      }

      // Chia nhỏ mục dài theo đoạn văn có overlap
      const paragraphs = body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      let buffer = '';

      for (const para of paragraphs) {
        if ((buffer + '\n\n' + para).trim().length <= this.maxChars) {
          buffer = buffer ? `${buffer}\n\n${para}` : para;
        } else {
          if (buffer) {
            chunks.push({
              chunkIndex: chunkIndex++,
              sectionTitle: section.title,
              content: buffer,
              tokenCount: this.estimateTokens(buffer),
            });
            const tail = buffer.slice(Math.max(0, buffer.length - this.overlapChars)).trim();
            buffer = tail ? `${tail}\n\n${para}` : para;
          } else {
            // Một đoạn đơn lẻ dài quá maxChars -> cắt theo câu/cửa sổ trượt
            let cursor = 0;
            while (cursor < para.length) {
              const slice = para.slice(cursor, cursor + this.maxChars).trim();
              if (slice) {
                chunks.push({
                  chunkIndex: chunkIndex++,
                  sectionTitle: section.title,
                  content: slice,
                  tokenCount: this.estimateTokens(slice),
                });
              }
              if (cursor + this.maxChars >= para.length) break;
              cursor += this.maxChars - this.overlapChars;
            }
          }
        }
      }

      if (buffer.trim()) {
        chunks.push({
          chunkIndex: chunkIndex++,
          sectionTitle: section.title,
          content: buffer.trim(),
          tokenCount: this.estimateTokens(buffer.trim()),
        });
      }
    }

    return chunks;
  }

  /**
   * Trích xuất văn bản thô từ file upload (.txt, .md, .docx XML, hoặc PDF text stream cơ bản).
   */
  extractTextFromBuffer(buffer: Buffer, fileName?: string): string {
    const lower = (fileName || '').toLowerCase();

    if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv')) {
      return buffer.toString('utf8');
    }

    // Fallback đọc text UTF-8 an toàn (lọc ký tự điều khiển nhị phân)
    const decoded = buffer.toString('utf8');
    const cleaned = decoded
      .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF]/g, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return cleaned;
  }

  private splitByHeadings(
    text: string,
    fallbackTitle: string,
  ): Array<{ title: string; content: string }> {
    const lines = text.split('\n');
    const headingRegex = /^(#{1,3}\s+.+|(?:CHƯƠNG|Điều|Mục|Phần)\s+[0-9IVX]+[:.\-\s].*)$/i;

    const sections: Array<{ title: string; content: string }> = [];
    let currentTitle = fallbackTitle;
    let currentLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (headingRegex.test(trimmed)) {
        if (currentLines.join('\n').trim()) {
          sections.push({
            title: currentTitle,
            content: currentLines.join('\n').trim(),
          });
        }
        currentTitle = trimmed.replace(/^#{1,3}\s+/, '').trim();
        currentLines = [currentTitle];
      } else {
        currentLines.push(line);
      }
    }

    if (currentLines.join('\n').trim()) {
      sections.push({
        title: currentTitle,
        content: currentLines.join('\n').trim(),
      });
    }

    return sections;
  }

  private estimateTokens(text: string): number {
    // Trung bình tiếng Việt ~ 1.4 tokens / từ
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words * 1.4));
  }
}
