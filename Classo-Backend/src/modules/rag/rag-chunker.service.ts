import { Injectable } from '@nestjs/common';
import * as zlib from 'zlib';

export interface TextChunk {
  chunkIndex: number;
  sectionTitle: string;
  content: string;
  tokenCount: number;
}

/**
 * Bộ cắt văn bản tiếng Việt theo cấu trúc Chương/Điều/Đề mục (Recursive Section Chunker)
 * kèm bộ trích xuất văn bản thực tế cho .txt, .md, .csv, .docx (giải nén ZIP word/document.xml) và .pdf cơ bản.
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

      const paragraphs = body.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      let buffer = '';

      for (const para of paragraphs) {
        if ((buffer + '\n\n' + para).trim().length <= this.maxChars) {
          buffer = buffer ? `${buffer}\n\n${para}` : para;
        } else if (buffer) {
          chunks.push({
            chunkIndex: chunkIndex++,
            sectionTitle: section.title,
            content: buffer,
            tokenCount: this.estimateTokens(buffer),
          });
          const tail = buffer.slice(Math.max(0, buffer.length - this.overlapChars)).trim();
          buffer = tail ? `${tail}\n\n${para}` : para;
        } else {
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
   * Trích xuất văn bản tiếng Việt từ file upload:
   * - .txt / .md / .csv / .json: đọc trực tiếp UTF-8
   * - .docx (OOXML ZIP): giải nén entry `word/document.xml` và ghép các thẻ `<w:t>`, `<w:p>`
   * - .pdf: giải nén các luồng FlateDecode và trích xuất chuỗi văn bản trong khối BT..ET
   */
  extractTextFromBuffer(buffer: Buffer, fileName?: string): string {
    const lower = (fileName || '').toLowerCase();

    if (lower.endsWith('.txt') || lower.endsWith('.md') || lower.endsWith('.csv') || lower.endsWith('.json')) {
      return buffer.toString('utf8').replace(/^\uFEFF/, '').trim();
    }

    // Kiểm tra chữ ký ZIP (PK\x03\x04) cho file .docx
    if (lower.endsWith('.docx') || (buffer.length > 4 && buffer[0] === 0x50 && buffer[1] === 0x4b)) {
      const docxText = this.extractDocxXmlText(buffer);
      if (docxText.trim().length > 0) {
        return docxText.trim();
      }
    }

    // Kiểm tra chữ ký PDF (%PDF)
    if (lower.endsWith('.pdf') || (buffer.length > 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF')) {
      const pdfText = this.extractPdfText(buffer);
      if (pdfText.trim().length > 0) {
        return pdfText.trim();
      }
      return '';
    }

    const decoded = buffer.toString('utf8').replace(/^\uFEFF/, '');
    return decoded
      .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF]/g, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /** Đọc ZIP Local File Headers để giải nén `word/document.xml` trong file .docx không cần thư viện ngoài */
  private extractDocxXmlText(zipBuf: Buffer): string {
    let offset = 0;
    while (offset + 30 <= zipBuf.length) {
      const sig = zipBuf.readUInt32LE(offset);
      if (sig !== 0x04034b50) {
        offset += 1;
        continue;
      }
      const compressionMethod = zipBuf.readUInt16LE(offset + 8);
      const compressedSize = zipBuf.readUInt32LE(offset + 18);
      const fileNameLen = zipBuf.readUInt16LE(offset + 26);
      const extraLen = zipBuf.readUInt16LE(offset + 28);
      const nameStart = offset + 30;
      const dataStart = nameStart + fileNameLen + extraLen;

      if (dataStart > zipBuf.length) break;
      const entryName = zipBuf.subarray(nameStart, nameStart + fileNameLen).toString('utf8');

      let dataEnd = dataStart + compressedSize;
      // Nếu bit 3 (data descriptor) bật khiến compressedSize = 0, dò tới chữ ký PK kế tiếp
      if (compressedSize === 0) {
        const nextPk = zipBuf.indexOf(Buffer.from([0x50, 0x4b]), dataStart);
        dataEnd = nextPk !== -1 ? nextPk : zipBuf.length;
      }

      if (entryName === 'word/document.xml' && dataEnd <= zipBuf.length) {
        const rawEntry = zipBuf.subarray(dataStart, dataEnd);
        try {
          const xmlBuf =
            compressionMethod === 8
              ? zlib.inflateRawSync(rawEntry)
              : compressionMethod === 0
                ? rawEntry
                : null;
          if (!xmlBuf) return '';
          const xml = xmlBuf.toString('utf8');
          return xml
            .replace(/<\/w:p>/g, '\n')
            .replace(/<w:tab\/>/g, '\t')
            .replace(/<w:br[^>]*\/>/g, '\n')
            .replace(/<[^>]+>/g, '')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/[ \t]{2,}/g, ' ')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
        } catch {
          return '';
        }
      }

      offset = Math.max(offset + 30, dataEnd);
    }
    return '';
  }

  /** Giải nén các stream FlateDecode cơ bản trong file PDF văn bản */
  private extractPdfText(pdfBuf: Buffer): string {
    const rawLatin = pdfBuf.toString('latin1');
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    const pieces: string[] = [];
    let match: RegExpExecArray | null;

    while ((match = streamRegex.exec(rawLatin)) !== null) {
      const streamBytes = Buffer.from(match[1], 'latin1');
      let content = '';
      try {
        content = zlib.inflateSync(streamBytes).toString('utf8');
      } catch {
        content = streamBytes.toString('utf8');
      }

      const strRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|')|\[([\s\S]*?)\]\s*TJ/g;
      let sm: RegExpExecArray | null;
      while ((sm = strRegex.exec(content)) !== null) {
        const token = (sm[1] ?? sm[2] ?? '')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\n/g, '\n')
          .replace(/\(([^()]*)\)/g, '$1 ')
          .replace(/-?\d+(?:\.\d+)?/g, ' ');
        if (token.trim()) pieces.push(token.trim());
      }
    }

    return pieces
      .join(' ')
      .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF]/g, ' ')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();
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
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words * 1.4));
  }
}
